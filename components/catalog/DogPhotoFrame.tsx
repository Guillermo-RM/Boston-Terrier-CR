import Image from 'next/image'
import { photoFraming } from '@/lib/dog-display'
import type { DogPhoto } from '@/lib/validation/dog'
import styles from './DogPhotoFrame.module.css'

type DogPhotoFrameProps = {
  photo: DogPhoto
  alt: string
  sizes: string
  className?: string
  children?: React.ReactNode
}

/**
 * Shows a dog photo without cutting the dog: the photo is fitted inside the frame
 * (or filled using the admin's focus point) over a blurred copy of itself.
 */
export function DogPhotoFrame({ photo, alt, sizes, className, children }: DogPhotoFrameProps) {
  const framing = photoFraming(photo)
  return (
    <div className={[styles.frame, className].filter(Boolean).join(' ')}>
      {framing.objectFit === 'contain' ? (
        <span className={styles.backdrop} aria-hidden="true">
          <Image src={photo.url} alt="" fill sizes="64px" />
        </span>
      ) : null}
      <Image className={styles.photo} src={photo.url} alt={alt} fill sizes={sizes} style={framing} />
      {children}
    </div>
  )
}
