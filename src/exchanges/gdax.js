import Exchange from '../services/exchange'

// Coinbase Exchange (ex Coinbase Pro / GDAX).
// The old api.pro.coinbase.com host is retired, the new one is api.exchange.coinbase.com
class Gdax extends Exchange {
  constructor(options) {
    super(options)

    this.id = 'gdax'

    this.endpoints = {
      PRODUCTS: 'https://api.exchange.coinbase.com/products',
      TRADES: () => `https://api.exchange.coinbase.com/products/${this.pair}/trades`
    }

    this.matchPairName = pair => {
      if (!this.products) {
        return false
      }

      if (typeof this.products === 'object') {
        return this.products[pair] || false
      }

      if (Array.isArray(this.products) && this.products.indexOf(pair) !== -1) {
        return pair.substr(0, 3) + '-' + pair.substr(3, pair.length)
      }

      return false
    }

    this.options = Object.assign(
      {
        url: 'wss://ws-feed.exchange.coinbase.com'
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
            type: 'subscribe',
            channels: [{ name: 'matches', product_ids: this.pairs }]
          })
        )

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
    // 'matches' side is the maker side, so the taker side is the opposite
    if (json && json.type === 'match' && +json.size > 0) {
      return [
        {
          exchange: this.id,
          timestamp: +new Date(json.time),
          price: +json.price,
          size: +json.size,
          side: json.side === 'buy' ? 'sell' : 'buy'
        }
      ]
    }

    return false
  }

  formatProducts(data) {
    return data.reduce((products, product) => {
      if (!product.trading_disabled && product.status === 'online') {
        products[product.base_currency + product.quote_currency] = product.id
      }

      return products
    }, {})
  }
}

export default Gdax
