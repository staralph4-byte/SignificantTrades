import Exchange from '../services/exchange'

class Bitfinex extends Exchange {
  constructor(options) {
    super(options)

    this.id = 'bitfinex'

    this.endpoints = {
      // v2 config endpoint (v1 /symbols no longer sends CORS headers)
      PRODUCTS: 'https://api.bitfinex.com/v2/conf/pub:list:pair:exchange',
      TRADES: () => `https://api.bitfinex.com/v2/trades/t${this.pair}/hist?limit=1000`
    }

    // api.bitfinex.com sends no CORS headers, so the browser usually cannot read
    // the product list. Keep the main pairs as a fallback, the trade socket still works.
    this.fallbackProducts = [
      'BTCUSD',
      'ETHUSD',
      'SOLUSD',
      'XRPUSD',
      'LTCUSD',
      'DOGEUSD',
      'ADAUSD',
      'BCHUSD',
      'EOSUSD',
      'XMRUSD',
      'TRXUSD',
      'AVAXUSD',
      'LINKUSD',
      'DOTUSD',
      'BTCUST',
      'ETHUST'
    ]

    this.matchPairName = pair => {
      if (pair && pair.endsWith('UST')) {
        pair = pair.slice(0, -3) + 'USD'
      }

      if (!this.products) {
        return false
      }

      if (Array.isArray(this.products) && this.products.indexOf(pair) !== -1) {
        return pair
      }

      return false
    }

    this.options = Object.assign(
      {
        url: 'wss://api.bitfinex.com/ws/2'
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

      this.api.onmessage = event => this.queueTrades(this.formatLiveTrades(JSON.parse(event.data)))
      this.api.onopen = e => {
        for (let pair of this.pairs) {
          this.api.send(
            JSON.stringify({
              event: 'subscribe',
              channel: 'trades',
              symbol: 't' + pair
            })
          )
        }

        this.emitOpen(e)

        resolve()
      }
      this.api.onclose = this.emitClose.bind(this)
      this.api.onerror = () => {
        this.emitError({ message: `${this.id} disconnected` })

        reject()
      }
    })
  }

  disconnect() {
    if (!super.disconnect()) return

    if (this.api && this.api.readyState < 2) {
      this.api.close()
    }
  }

  formatLiveTrades(json) {
    if (!json || json[1] !== 'te') {
      return
    }

    return [
      {
        exchange: this.id,
        timestamp: +new Date(json[2][1]),
        price: +json[2][3],
        size: Math.abs(json[2][2]),
        side: json[2][2] < 0 ? 'sell' : 'buy'
      }
    ]
  }

  fetchProducts() {
    return super.fetchProducts().then(products => {
      if (!products || (Array.isArray(products) && !products.length)) {
        console.log(`[${this.id}] product list blocked, using the fallback pairs`)

        this.products = this.fallbackProducts.slice()

        this.indexProducts()
      }

      return this.products
    })
  }

  formatProducts(data) {
    // response is [[ "BTC:USD", "BTC:UST", ... ]]
    const list = Array.isArray(data) && Array.isArray(data[0]) ? data[0] : data

    return list.filter(a => typeof a === 'string').map(a => a.replace(':', '').toUpperCase())
  }
}

export default Bitfinex
