import Exchange from '../services/exchange'

class BinanceFutures extends Exchange {
  constructor(options) {
    super(options)

    this.id = 'binance_futures'

    this.endpoints = {
      PRODUCTS: 'https://fapi.binance.com/fapi/v1/exchangeInfo'
    }

    this.matchPairName = pair => {
      if (this.products.indexOf(pair) !== -1) {
        return pair.toLowerCase()
      }

      pair = pair.replace(/USD$/, 'USDT')

      if (this.products.indexOf(pair) !== -1) {
        return pair.toLowerCase()
      }

      return false
    }

    this.options = Object.assign(
      {
        // the combined /stream?streams= endpoint no longer answers,
        // a plain /ws socket plus SUBSCRIBE does
        url: () => {
          return `wss://fstream.binance.com/ws`
        }
      },
      this.options
    )

    // some networks accept the futures socket but send no events on it,
    // the REST trade list is then used as a fallback
    this._wsTradeAt = 0
    this._polling = null
    this._lastRestTradeId = 0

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
        // "aggTrade" streams answer the subscribe call but send no trades anymore,
        // the plain "trade" stream still works
        const params = []

        for (let pair of this.pairs) {
          params.push(`${pair}@trade`)
          params.push(`${pair}@forceOrder`)
        }

        this.api.send(
          JSON.stringify({
            method: 'SUBSCRIBE',
            params: params,
            id: 1
          })
        )

        this.keepalive = setInterval(() => {
          if (this.api && this.api.readyState === 1) {
            this.api.send(JSON.stringify({ method: 'PING', id: +new Date() }))
          }
        }, 180000)

        this._wsTradeAt = 0
        this.startFallbackWatchdog()

        this.emitOpen(e)

        resolve()
      }

      this.api.onclose = event => {
        clearInterval(this.keepalive)
        clearTimeout(this._watchdog)
        this.stopPolling()

        this.emitClose(event)
      }

      this.api.onerror = () => {
        this.emitError({ message: `${this.id} disconnected` })

        reject()
      }
    })
  }

  startFallbackWatchdog() {
    clearTimeout(this._watchdog)

    this._watchdog = setTimeout(() => {
      if (!this._wsTradeAt) {
        this.startPolling()
      }
    }, 8000)
  }

  startPolling() {
    if (this._polling) {
      return
    }

    console.log(`[${this.id}] no websocket trades, polling the REST trade list`)

    this._lastRestTradeId = 0
    this._polling = setInterval(this.pollTrades.bind(this), 2000)

    this.pollTrades()
  }

  stopPolling() {
    if (this._polling) {
      clearInterval(this._polling)
      this._polling = null
    }
  }

  pollTrades() {
    const symbol = (this.pair || '').toUpperCase()

    if (!symbol) {
      return
    }

    fetch(`https://fapi.binance.com/fapi/v1/trades?symbol=${symbol}&limit=1000`)
      .then(response => response.json())
      .then(trades => {
        if (!Array.isArray(trades) || !trades.length) {
          return
        }

        trades.sort((a, b) => a.id - b.id)

        const now = +new Date()

        let fresh

        if (!this._lastRestTradeId) {
          // first poll: only keep the last 3 seconds, not the whole history
          fresh = trades.filter(trade => now - trade.time < 3000)
        } else {
          fresh = trades.filter(trade => trade.id > this._lastRestTradeId)
        }

        this._lastRestTradeId = trades[trades.length - 1].id

        if (!fresh.length) {
          return
        }

        this.queueTrades(
          fresh.map(trade => ({
            exchange: this.id,
            timestamp: trade.time,
            price: +trade.price,
            size: +trade.qty,
            side: trade.isBuyerMaker ? 'sell' : 'buy'
          }))
        )
      })
      .catch(() => {})
  }

  disconnect() {
    if (!super.disconnect()) return

    clearInterval(this.keepalive)
    clearTimeout(this._watchdog)
    this.stopPolling()

    if (this.api && this.api.readyState < 2) {
      this.api.close()
    }
  }

  formatLiveTrades(json) {
    if (!json) {
      return
    }

    // combined stream payloads wrap the event in "data"
    const event = json.data || json

    if (!event.e) {
      // subscribe acknowledgement or pong
      return
    }

    if (event.e === 'trade') {
      this._wsTradeAt = +new Date()

      // the socket is alive again, drop the REST fallback
      this.stopPolling()

      return [
        {
          exchange: this.id,
          timestamp: +event.T,
          price: +event.p,
          size: +event.q,
          side: event.m ? 'sell' : 'buy'
        }
      ]
    }

    if (event.e === 'forceOrder') {
      return [
        {
          exchange: this.id,
          timestamp: +event.o.T,
          price: +event.o.p,
          size: +event.o.q,
          side: event.o.S === 'BUY' ? 'buy' : 'sell',
          liquidation: true
        }
      ]
    }

    return false
  }

  formatProducts(data) {
    return data.symbols.map(a => a.symbol)
  }
}

export default BinanceFutures
