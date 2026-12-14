import Exchange from '../services/exchange'

class Deribit extends Exchange {
  constructor(options) {
    super(options)

    this.id = 'deribit'

    this.endpoints = {
      // v1 public API is gone, v2 is the current one
      PRODUCTS: 'https://www.deribit.com/api/v2/public/get_instruments?currency=BTC&kind=future'
    }

    this.options = Object.assign(
      {
        url: () => {
          return `wss://www.deribit.com/ws/api/v2`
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

      this.api.onopen = e => {
        this.api.send(
          JSON.stringify({
            jsonrpc: '2.0',
            id: 1,
            method: 'public/subscribe',
            params: {
              // "raw" is not available without authentication, 100ms is
              channels: this.pairs.map(pair => 'trades.' + pair + '.100ms')
            }
          })
        )

        this.keepalive = setInterval(() => {
          this.api.send(
            JSON.stringify({
              jsonrpc: '2.0',
              id: 2,
              method: 'public/ping'
            })
          )
        }, 60000)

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

  formatLiveTrades(json) {
    if (!json || !json.params || !json.params.data || !json.params.data.length) {
      return
    }

    return json.params.data.map(a => {
      const trade = {
        exchange: this.id,
        timestamp: +a.timestamp,
        price: +a.price,
        // amount is quoted in USD
        size: a.amount / a.price,
        side: a.direction
      }

      if (a.liquidation) {
        trade.liquidation = true
      }

      return trade
    })
  }

  formatProducts(data) {
    return (data.result || []).reduce((output, product) => {
      output[product.settlement_period === 'perpetual' ? product.base_currency + product.quote_currency : product.instrument_name] =
        product.instrument_name

      return output
    }, {})
  }
}

export default Deribit
