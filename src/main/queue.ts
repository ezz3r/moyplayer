interface Job {
  key: string
  start: () => void
}

/** Runs at most `limit` tasks at once. Tasks with the same key share one run. */
export class Queue {
  private waiting: Job[] = []
  private promises = new Map<string, Promise<unknown>>()
  private active = 0

  constructor(private limit: number) {}

  add<T>(key: string, task: () => Promise<T>, urgent = false): Promise<T> {
    const existing = this.promises.get(key)
    if (existing) {
      const index = this.waiting.findIndex((job) => job.key === key)
      if (urgent && index > 0) this.waiting.unshift(...this.waiting.splice(index, 1))
      return existing as Promise<T>
    }
    const promise = new Promise<T>((resolve, reject) => {
      const start = (): void => {
        this.active++
        task()
          .then(resolve, reject)
          .finally(() => {
            this.active--
            this.promises.delete(key)
            this.next()
          })
      }
      this.waiting[urgent ? 'unshift' : 'push']({ key, start })
    })
    this.promises.set(key, promise)
    this.next()
    return promise
  }

  private next(): void {
    while (this.active < this.limit) {
      const job = this.waiting.shift()
      if (!job) return
      job.start()
    }
  }
}
