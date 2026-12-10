import { useImageUrl } from '../../db/repo'
import type { Item } from '../../lib/types'
import { Silhouette } from '../../ui/Silhouette'

export function ItemImage({ item, size, className = '' }: { item: Item; size: 'full' | 'thumb'; className?: string }) {
  const url = useImageUrl(item.imageId, size)
  if (url) return <img src={url} alt={`${item.brand} ${item.model}`} className={`object-contain ${className}`} />
  return <Silhouette category={item.category} color={item.colors[0]} className={className} />
}
