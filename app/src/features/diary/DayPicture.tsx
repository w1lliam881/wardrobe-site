import { useImageUrl } from '../../db/repo'
import type { Item } from '../../lib/types'
import { OutfitCollage } from '../studio/OutfitCollage'

/** The picture of a day: the mirror photo if there is one, otherwise a flat-lay of the items. */
export function DayPicture({ photoId, items, size = 'thumb', className = '' }: { photoId: string | null; items: Item[]; size?: 'thumb' | 'full'; className?: string }) {
  const url = useImageUrl(photoId, size)
  return (
    <div className={`relative aspect-[4/5] overflow-hidden bg-paper-2 ${className}`}>
      {url
        ? <img src={url} alt="Dagens outfit" className="absolute inset-0 h-full w-full object-cover" />
        : <OutfitCollage items={items} showNumbers={false} />}
    </div>
  )
}
