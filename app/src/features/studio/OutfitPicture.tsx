import { useImageUrl } from '../../db/repo'
import type { Item } from '../../lib/types'
import { OutfitCollage } from './OutfitCollage'

/** A look's picture: your photo of it if there is one, otherwise the items laid out flat. */
export function OutfitPicture({ photoId, items, size = 'thumb', className = '' }: { photoId?: string | null; items: Item[]; size?: 'thumb' | 'full'; className?: string }) {
  const url = useImageUrl(photoId ?? null, size)
  return (
    <div className={`relative aspect-[4/5] overflow-hidden rounded-lg bg-kraft/70 ${className}`}>
      {url
        ? <img src={url} alt="Foto av looken" className="absolute inset-0 h-full w-full object-cover" />
        : <OutfitCollage items={items} showNumbers={false} />}
    </div>
  )
}
