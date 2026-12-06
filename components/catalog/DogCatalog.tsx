import Link from 'next/link'
import { buildDogInquiryMessage, formatDogMeta, formatPrice } from '@/lib/dog-display'
import { getWhatsappHref } from '@/lib/whatsapp'
import type { DogView } from '@/lib/repositories/dogs'
import { DogPhotoFrame } from './DogPhotoFrame'
import styles from './DogCatalog.module.css'

type DogCatalogProps = {
  dogs: DogView[]
  defaultWhatsappHref: string
  emptyLabel?: string
  emptyTitle?: string
  emptyDescription?: string
}

export function DogCatalog({
  dogs,
  defaultWhatsappHref,
  emptyLabel = 'Próxima camada',
  emptyTitle = 'Estamos preparando nuevas historias.',
  emptyDescription = 'Escríbenos para conocer la próxima disponibilidad de Boston Terrier en Costa Rica.',
}: DogCatalogProps) {
  if (!dogs.length) {
    return (
      <div className={styles.empty}>
        <p className={styles.eyebrow}>{emptyLabel}</p>
        <h2>{emptyTitle}</h2>
        <p>{emptyDescription}</p>
        <Link className={styles.whatsappButton} href={defaultWhatsappHref} target={isExternal(defaultWhatsappHref) ? '_blank' : undefined}>
          Consultar disponibilidad <span aria-hidden="true">↗</span>
        </Link>
      </div>
    )
  }

  return (
    <div className={styles.grid}>
      {dogs.map((dog) => {
        const dogWhatsappHref = getWhatsappHref(buildDogInquiryMessage(dog))
        const price = formatPrice(dog.price)
        return (
          <Link className={styles.card} key={dog.id} href={dogWhatsappHref} target="_blank" rel="noopener noreferrer" aria-label={`Consultar por WhatsApp sobre ${dog.name}`}>
            <DogPhotoFrame
              className={styles.image}
              photo={dog.photos[0]}
              alt={`${dog.name}, Boston Terrier disponible`}
              sizes="(max-width: 720px) 100vw, (max-width: 1100px) 50vw, 33vw"
            >
              <span>Disponible</span>
            </DogPhotoFrame>

            <div className={styles.body}>
              <p className={styles.meta}>{formatDogMeta(dog)}</p>
              <div className={styles.titleRow}>
                <h2>{dog.name}</h2>
                {price ? <strong>{price}</strong> : null}
              </div>
              <div className={styles.features}>
                {dog.hasPedigree ? <span>Pedigree</span> : null}
                {dog.hasAwards ? <span>Premiado</span> : null}
              </div>
              <span className={styles.whatsappButton}>Consultar cachorro <span aria-hidden="true">↗</span></span>
            </div>
          </Link>
        )
      })}
    </div>
  )
}

function isExternal(href: string) {
  return href.startsWith('http')
}
