import type { DogPhoto } from '@/lib/validation/dog'

type DisplayableDog = {
  name: string
  gender: string
  color: string
  daysOld?: number | null
  price?: number | null
}

/** Returns a readable age, or null when the age was not provided. */
export function formatAge(days?: number | null) {
  if (days == null || !Number.isFinite(days) || days < 0) return null
  if (days < 60) return `${days} ${days === 1 ? 'día' : 'días'}`
  const months = Math.floor(days / 30)
  if (months < 24) return `${months} ${months === 1 ? 'mes' : 'meses'}`
  const years = Math.floor(months / 12)
  return `${years} ${years === 1 ? 'año' : 'años'}`
}

/** Returns a formatted CRC price, or null when there is no price (missing or 0). */
export function formatPrice(price?: number | null) {
  if (!hasPrice(price)) return null
  return new Intl.NumberFormat('es-CR', { style: 'currency', currency: 'CRC', maximumFractionDigits: 0 }).format(price)
}

export function hasPrice(price?: number | null): price is number {
  return typeof price === 'number' && Number.isFinite(price) && price > 0
}

/** "2 meses · Macho · Blanco y negro", skipping the age when it is unknown. */
export function formatDogMeta(dog: DisplayableDog) {
  return [formatAge(dog.daysOld), dog.gender, dog.color].filter(Boolean).join(' · ')
}

export function buildDogInquiryMessage(dog: DisplayableDog) {
  const age = formatAge(dog.daysOld)
  const price = formatPrice(dog.price)
  const details = [
    age ? `Edad: ${age}` : null,
    `Género: ${dog.gender}`,
    `Color: ${dog.color}`,
    price ? `Precio: ${price}` : null,
  ].filter(Boolean).join('\n')

  return `Hola, me interesa el cachorro ${dog.name}.

${details}

¿Podrían brindarme más información?`
}

/** CSS object-fit / object-position for a photo, following the admin's framing choice. */
export function photoFraming(photo: Pick<DogPhoto, 'fit' | 'focusX' | 'focusY'>) {
  const fit = photo.fit ?? 'contain'
  const x = photo.focusX ?? 50
  const y = photo.focusY ?? 50
  return { objectFit: fit, objectPosition: `${x}% ${y}%` } as const
}
