import { protocol } from 'electron'
import { createReadStream } from 'node:fs'
import { stat } from 'node:fs/promises'
import { extname } from 'node:path'
import { Readable } from 'node:stream'
import type { Clip } from '../shared/types'
import type { MediaService } from './media'
import { parseRange } from './range'

const TYPES: Record<string, string> = {
  '.jpg': 'image/jpeg',
  '.mp4': 'video/mp4',
  '.m4v': 'video/mp4',
  '.mov': 'video/mp4',
  '.mkv': 'video/webm',
  '.webm': 'video/webm',
  '.flv': 'video/x-flv'
}

export function registerClipScheme(): void {
  protocol.registerSchemesAsPrivileged([
    {
      scheme: 'clip',
      privileges: { standard: true, secure: true, stream: true, supportFetchAPI: true }
    }
  ])
}

/** Streams a file with range support, which the video element needs for seeking. */
async function serve(path: string, request: Request): Promise<Response> {
  const { size } = await stat(path)
  const range = parseRange(request.headers.get('range'), size)
  if (range === 'invalid') {
    return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${size}` } })
  }
  const headers: Record<string, string> = {
    'Content-Type': TYPES[extname(path).toLowerCase()] ?? 'application/octet-stream',
    'Content-Length': String(range ? range.end - range.start + 1 : size),
    'Accept-Ranges': 'bytes'
  }
  if (range) headers['Content-Range'] = `bytes ${range.start}-${range.end}/${size}`
  const body = size ? Readable.toWeb(createReadStream(path, range ?? {})) : null
  return new Response(body as ReadableStream | null, { status: range ? 206 : 200, headers })
}

/**
 * clip://video/<id>, clip://thumb/<id> and clip://remux/<id>. Only files known to the library are reachable,
 * the renderer never passes paths.
 */
export function handleClipProtocol(
  find: (id: string) => Clip | undefined,
  media: MediaService
): void {
  protocol.handle('clip', async (request) => {
    const url = new URL(request.url)
    const clip = find(url.pathname.slice(1))
    if (!clip) return new Response(null, { status: 404 })
    try {
      if (url.host === 'video') return await serve(clip.path, request)
      if (url.host === 'remux') return await serve(media.remuxPath(clip), request)
      if (url.host === 'thumb') {
        await media.request(clip, true)
        return await serve(media.posterPath(clip), request)
      }
    } catch (error) {
      console.warn(`${request.url}: ${(error as Error).message}`)
    }
    return new Response(null, { status: 404 })
  })
}
