import Exchange from '../services/exchange'

// Bybit replaced the old "realtime" API with v5 public streams.
class Bybit extends Exchange {
  constructor(options) {
    super(options)

    this.id = 'bybit'

    // fallback list, replaced by the API response when it arrives
    this.products = ['BTCUSD', 'ETHUSD', 'SOLUSD', 'XRPUSD', 'DOGEUSD']

    this.endpoints = {
      PRODUCTS: 'https://api.bybit.com/v5/market/instruments-info?category=inverse&limit=1000'
    }

    this.matchPairName = pair => {
      if (Array.isArray(this.products) && this.products.indexOf(pair) !== -1) {
        return pair
      }

      return false
    }

    this.options = Object.assign(
      {
        url: () => {
          return `wss://stream.bybit.com/v5/public/inverse`
        }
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

      this.api.onopen = () => {
        this.api.send(
          JSON.stringify({
            op: 'subscribe',
            args: this.pairs.map(pair => 'publicTrade.' + pair)
          })
        )

        this.keepalive = setInterval(() => {
          this.api.send(JSON.stringify({ op: 'ping' }))
        }, 20000)

        this.emitOpen(event)

        resolve()
      }

      this.api.onclose = event => {
        clearInterval(this.keepalive)

        this.emitClose(event)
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

  formatLiveTrades(json) {
    if (!json || !json.topic || json.topic.indexOf('publicTrade.') !== 0 || !json.data || !json.data.length) {
      return
    }

    return json.data.map(trade => {
      return {
        exchange: this.id,
        timestamp: +trade.T,
        price: +trade.p,
        // v5 sends the size in contracts, inverse contracts are quoted in USD
        size: +trade.v / +trade.p,
        side: trade.S === 'Buy' ? 'buy' : 'sell'
      }
    })
  }

  formatProducts(data) {
    if (!data || !data.result || !data.result.list) {
      return []
    }

    return data.result.list.filter(instrument => instrument.status === 'Trading').map(instrument => instrument.symbol)
  }
}

export default Bybit
