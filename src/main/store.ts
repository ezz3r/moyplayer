import { mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs'
import { dirname } from 'node:path'

/** Small JSON file store with atomic writes. A broken file is kept as backup, never overwritten. */
export class JsonStore<T extends object> {
  data: T

  constructor(
    private file: string,
    defaults: T
  ) {
    this.data = defaults
    let text: string
    try {
      text = readFileSync(file, 'utf8')
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') return
      throw error
    }
    try {
      const parsed: unknown = JSON.parse(text)
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) throw new Error()
      this.data = { ...defaults, ...parsed }
    } catch {
      renameSync(file, `${file}.${Date.now()}.bak`)
    }
  }

  save(): void {
    mkdirSync(dirname(this.file), { recursive: true })
    writeFileSync(`${this.file}.tmp`, JSON.stringify(this.data, null, 2))
    renameSync(`${this.file}.tmp`, this.file)
  }
}
