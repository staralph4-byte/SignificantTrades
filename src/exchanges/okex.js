import Exchange from '../services/exchange'

// OKX replaced the old OKEx v3 endpoints with the v5 API.
class Okex extends Exchange {
  constructor(options) {
    super(options)

    this.id = 'okex'
    this.types = {}
    this.specs = {}

    this.endpoints = {
      PRODUCTS: [
        'https://www.okx.com/api/v5/public/instruments?instType=SPOT',
        'https://www.okx.com/api/v5/public/instruments?instType=SWAP'
      ]
    }

    // 2019-11-06
    // retro compatibility for client without contract specification stored
    // -> force refresh of stored instruments / specs
    if (this.products && typeof this.specs === 'undefined') {
      delete this.products
    }

    this.matchPairName = pair => {
      if (!this.products) {
        return false
      }

      const id = this.products[pair]

      if (!id) {
        return false
      }

      this.types[id] = /-SWAP$/.test(id) ? 'swap' : 'spot'

      return id
    }

    this.options = Object.assign(
      {
        url: 'wss://ws.okx.com:8443/ws/v5/public'
      },
      this.options
    )

    this.initialize()
  }

  connect() {
    const validation = super.connect()
    if (!validation) return Promise.reject()
    else if (validation instanceof Promise) return validation

    return new Promise((resolve, reject) => {
      this.api = new WebSocket(this.getUrl())

      this.api.onmessage = event => this.queueTrades(this.formatLiveTrades(event.data))

      this.api.onopen = e => {
        this.api.send(
          JSON.stringify({
            op: 'subscribe',
            args: this.pairs.map(pair => ({ channel: 'trades', instId: pair }))
          })
        )

        this.keepalive = setInterval(() => {
          // OKX expects the literal text "ping"
          this.api.send('ping')
        }, 25000)

        this.emitOpen(e)

        resolve()
      }

      this.api.onclose = event => {
        this.emitClose(event)

        clearInterval(this.keepalive)
      }

      this.api.onerror = () => {
        this.emitError({ message: `${this.id} disconnected` })

        reject()
      }
    })
  }

  disconnect() {
    if (!super.disconnect()) return

    clearInterval(this.keepalive)

    if (this.api && this.api.readyState < 2) {
      this.api.close()
    }
  }

  formatLiveTrades(data) {
    let json

    try {
      json = JSON.parse(data)
    } catch (error) {
      return
    }

    if (!json || !json.arg || json.arg.channel !== 'trades' || !json.data || !json.data.length) {
      return
    }

    return json.data.map(trade => {
      const price = +trade.px

      let size

      if (typeof this.specs[trade.instId] !== 'undefined') {
        // contracts -> base currency
        size = (+trade.sz * this.specs[trade.instId]) / price
      } else {
        size = +trade.sz
      }

      return {
        exchange: this.id,
        timestamp: +trade.ts,
        price: price,
        size: size,
        side: trade.side
      }
    })
  }

  formatProducts(response) {
    const products = {}
    const specs = {}

    response.forEach(data => {
      if (!data || !data.data) {
        return
      }

      data.data.forEach(product => {
        if (product.state !== 'live') {
          return
        }

        const base = product.baseCcy || product.ctValCcy
        const quote = (product.quoteCcy || 'USD').replace(/USDT$/i, 'USD')

        if (product.instType === 'SPOT') {
          products[(base + quote).toUpperCase()] = product.instId
        } else if (product.instType === 'SWAP') {
          products[(base + quote).toUpperCase() + '-SWAP'] = product.instId
          specs[product.instId] = +product.ctVal
        }
      })
    })

    return {
      products,
      specs
    }
  }
}

export default Okex
