'use client'

import { useEffect, useId, useRef, useState, type DragEvent, type FormEvent, type PointerEvent } from 'react'
import { photoFraming } from '@/lib/dog-display'
import type { DogView } from '@/lib/repositories/dogs'
import type { DogInput, DogPhoto } from '@/lib/validation/dog'
import { WHATSAPP_NUMBER } from '@/lib/whatsapp'
import styles from './DogEditor.module.css'

const ACCEPTED_TYPES = ['image/jpeg', 'image/png', 'image/webp']
const MAX_FILE_SIZE = 10 * 1024 * 1024
const MAX_PHOTOS = 20

type Fit = NonNullable<DogPhoto['fit']>

/** A photo in the editor: already saved (publicId) or pending upload (file + local preview). */
type EditorPhoto = {
  key: string
  url: string
  publicId?: string
  file?: File
  fit: Fit
  focusX: number
  focusY: number
}

let keyCounter = 0
const nextKey = () => `photo-${++keyCounter}`

function fromSaved(photo: DogPhoto): EditorPhoto {
  return { key: nextKey(), url: photo.url, publicId: photo.publicId, fit: photo.fit ?? 'contain', focusX: photo.focusX ?? 50, focusY: photo.focusY ?? 50 }
}

export function DogEditor({ dog, onClose, onSaved }: Readonly<{ dog: DogView | null; onClose: () => void; onSaved: () => void }>) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const titleId = useId()
  const [photos, setPhotos] = useState<EditorPhoto[]>(() => (dog?.photos ?? []).map(fromSaved))
  const [selectedKey, setSelectedKey] = useState<string | null>(() => photos[0]?.key ?? null)
  const [dragKey, setDragKey] = useState<string | null>(null)
  const [dirty, setDirty] = useState(false)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')
  const previewUrls = useRef(new Set<string>())

  useEffect(() => {
    const dialog = dialogRef.current
    if (dialog && !dialog.open) dialog.showModal()
    const urls = previewUrls.current
    return () => urls.forEach((url) => URL.revokeObjectURL(url))
  }, [])

  const selected = photos.find((photo) => photo.key === selectedKey) ?? null

  function updatePhotos(next: EditorPhoto[] | ((current: EditorPhoto[]) => EditorPhoto[])) {
    setPhotos(next)
    setDirty(true)
  }

  function requestClose() {
    if (saving) return
    if (dirty && !confirm('Tienes cambios sin guardar. ¿Cerrar de todas formas?')) return
    onClose()
  }

  function addFiles(files: FileList | File[]) {
    const accepted: EditorPhoto[] = []
    const problems: string[] = []
    for (const file of Array.from(files)) {
      if (!ACCEPTED_TYPES.includes(file.type)) { problems.push(`${file.name}: solo JPG, PNG o WebP.`); continue }
      if (file.size > MAX_FILE_SIZE) { problems.push(`${file.name}: supera 10 MB.`); continue }
      const url = URL.createObjectURL(file)
      previewUrls.current.add(url)
      accepted.push({ key: nextKey(), url, file, fit: 'contain', focusX: 50, focusY: 50 })
    }
    const room = MAX_PHOTOS - photos.length
    if (accepted.length > room) problems.push(`Máximo ${MAX_PHOTOS} fotografías por cachorro.`)
    const added = accepted.slice(0, Math.max(room, 0))
    if (added.length) {
      updatePhotos((current) => [...current, ...added])
      setSelectedKey(added[0].key)
    }
    setMessage(problems.join(' '))
  }

  function move(key: string, offset: number) {
    updatePhotos((current) => {
      const from = current.findIndex((photo) => photo.key === key)
      const to = from + offset
      if (from < 0 || to < 0 || to >= current.length) return current
      const next = [...current]
      const [item] = next.splice(from, 1)
      next.splice(to, 0, item)
      return next
    })
  }

  function moveTo(key: string, targetKey: string) {
    if (key === targetKey) return
    updatePhotos((current) => {
      const item = current.find((photo) => photo.key === key)
      if (!item) return current
      const without = current.filter((photo) => photo.key !== key)
      const index = without.findIndex((photo) => photo.key === targetKey)
      without.splice(index < 0 ? without.length : index, 0, item)
      return without
    })
  }

  function makeMain(key: string) {
    updatePhotos((current) => {
      const item = current.find((photo) => photo.key === key)
      return item ? [item, ...current.filter((photo) => photo.key !== key)] : current
    })
  }

  function removePhoto(photo: EditorPhoto) {
    const text = photo.publicId
      ? '¿Quitar esta fotografía? Se eliminará definitivamente al guardar los cambios.'
      : '¿Quitar esta fotografía nueva?'
    if (!confirm(text)) return
    if (photo.file) {
      URL.revokeObjectURL(photo.url)
      previewUrls.current.delete(photo.url)
    }
    const remaining = photos.filter((item) => item.key !== photo.key)
    updatePhotos(remaining)
    if (selectedKey === photo.key) setSelectedKey(remaining[0]?.key ?? null)
  }

  function patchSelected(patch: Partial<Pick<EditorPhoto, 'fit' | 'focusX' | 'focusY'>>) {
    if (!selected) return
    updatePhotos((current) => current.map((photo) => (photo.key === selected.key ? { ...photo, ...patch } : photo)))
  }

  function setFocusFromPointer(event: PointerEvent<HTMLDivElement>) {
    if (!selected || selected.fit !== 'cover') return
    const rect = event.currentTarget.getBoundingClientRect()
    const clamp = (value: number) => Math.round(Math.min(100, Math.max(0, value)))
    patchSelected({
      focusX: clamp(((event.clientX - rect.left) / rect.width) * 100),
      focusY: clamp(((event.clientY - rect.top) / rect.height) * 100),
    })
  }

  function onTileDrop(event: DragEvent<HTMLElement>, targetKey: string) {
    event.preventDefault()
    if (dragKey) moveTo(dragKey, targetKey)
    else if (event.dataTransfer.files.length) addFiles(event.dataTransfer.files)
    setDragKey(null)
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!photos.length) { setMessage('Agrega al menos una fotografía.'); return }
    setSaving(true); setMessage('')
    const form = new FormData(event.currentTarget)
    try {
      // Upload new photos one by one; uploaded ones keep their publicId so a retry does not re-upload them.
      let current = photos
      for (const photo of current) {
        if (photo.publicId || !photo.file) continue
        setMessage(`Subiendo fotografía ${current.indexOf(photo) + 1} de ${current.length}…`)
        const uploadData = new FormData(); uploadData.set('file', photo.file)
        const response = await fetch('/api/admin/upload', { method: 'POST', body: uploadData })
        const result = await response.json()
        if (!response.ok) throw new Error(result.error?.message || 'Falló la carga de imagen.')
        current = current.map((item) => (item.key === photo.key ? { ...item, publicId: result.data.publicId, url: result.data.url, file: undefined } : item))
        setPhotos(current)
      }

      const optionalNumber = (name: string) => {
        const value = String(form.get(name) ?? '').trim()
        return value === '' ? undefined : Number(value)
      }

      const input: DogInput = {
        name: String(form.get('name') || ''),
        breed: 'Boston Terrier',
        gender: String(form.get('gender') || 'Macho') as DogInput['gender'],
        color: String(form.get('color') || ''),
        daysOld: optionalNumber('daysOld'),
        price: optionalNumber('price') ?? 0,
        hasPedigree: form.get('hasPedigree') === 'on',
        hasAwards: form.get('hasAwards') === 'on',
        photos: current.map((photo) => ({ url: photo.url, publicId: photo.publicId!, fit: photo.fit, focusX: photo.focusX, focusY: photo.focusY })),
        description: '',
        contactWhatsapp: WHATSAPP_NUMBER,
        available: form.get('available') === 'on',
        sold: dog?.sold ?? false,
      }

      setMessage('Guardando…')
      const response = await fetch(dog ? `/api/admin/dogs/${dog.id}` : '/api/admin/dogs', {
        method: dog ? 'PUT' : 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(input),
      })
      const result = await response.json()
      if (!response.ok) throw new Error(result.error?.message || 'No fue posible guardar.')
      onSaved()
    } catch (cause) {
      setMessage(cause instanceof Error ? cause.message : 'No fue posible guardar.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <dialog
      ref={dialogRef}
      className={styles.dialog}
      aria-labelledby={titleId}
      onCancel={(event) => { event.preventDefault(); requestClose() }}
      onClick={(event) => { if (event.target === event.currentTarget) requestClose() }}
    >
      <form className={styles.shell} onSubmit={submit} onChange={() => setDirty(true)}>
        <header className={styles.header}>
          <div>
            <p className={styles.eyebrow}>{dog ? 'Editar cachorro' : 'Nuevo cachorro'}</p>
            <h2 id={titleId}>{dog ? dog.name : 'Agregar cachorro'}</h2>
          </div>
          <button type="button" className={styles.closeButton} onClick={requestClose} aria-label="Cerrar">✕</button>
        </header>

        <div className={styles.body}>
          <section className={styles.fields} aria-label="Datos del cachorro">
            <label>Nombre<input name="name" defaultValue={dog?.name} required maxLength={120} /></label>
            <div className={styles.twoCols}>
              <label>Género<select name="gender" defaultValue={dog?.gender || 'Macho'}><option>Macho</option><option>Hembra</option></select></label>
              <label>Color<input name="color" defaultValue={dog?.color} required maxLength={120} /></label>
            </div>
            <div className={styles.twoCols}>
              <label>Edad en días <small>(opcional)</small><input name="daysOld" type="number" min="0" max="7300" step="1" inputMode="numeric" defaultValue={dog?.daysOld ?? ''} placeholder="Sin edad" /></label>
              <label>Precio CRC <small>(opcional)</small><input name="price" type="number" min="0" step="1" inputMode="numeric" defaultValue={dog?.price ? dog.price : ''} placeholder="Sin precio" /></label>
            </div>
            <p className={styles.hint}>Si dejas la edad o el precio vacíos (o el precio en 0), no se mostrarán en la web.</p>
            <div className={styles.checks}>
              <label><input name="hasPedigree" type="checkbox" defaultChecked={dog?.hasPedigree} /> Pedigree</label>
              <label><input name="hasAwards" type="checkbox" defaultChecked={dog?.hasAwards} /> Premios</label>
              <label><input name="available" type="checkbox" defaultChecked={dog?.available ?? true} /> Publicado</label>
            </div>
          </section>

          <section className={styles.photos} aria-label="Fotografías">
            <div className={styles.photosHeader}>
              <h3>Fotografías <span>{photos.length}/{MAX_PHOTOS}</span></h3>
              <p>La primera es la foto principal. Arrastra para reordenar o usa las flechas.</p>
            </div>

            <ul className={styles.photoGrid}>
              {photos.map((photo, index) => (
                <li
                  key={photo.key}
                  className={[styles.tile, photo.key === selectedKey ? styles.tileSelected : '', photo.key === dragKey ? styles.tileDragging : ''].join(' ')}
                  draggable={!saving}
                  onDragStart={(event) => { setDragKey(photo.key); event.dataTransfer.effectAllowed = 'move' }}
                  onDragEnd={() => setDragKey(null)}
                  onDragOver={(event) => event.preventDefault()}
                  onDrop={(event) => onTileDrop(event, photo.key)}
                >
                  <button type="button" className={styles.tileImage} onClick={() => setSelectedKey(photo.key)} aria-label={`Ajustar fotografía ${index + 1}`} aria-pressed={photo.key === selectedKey}>
                    {/* eslint-disable-next-line @next/next/no-img-element -- local previews (blob:) cannot use next/image */}
                    <img src={photo.url} alt="" style={photoFraming(photo)} draggable={false} />
                    {index === 0 ? <span className={styles.mainBadge}>Principal</span> : null}
                    {!photo.publicId ? <span className={styles.newBadge}>Nueva</span> : null}
                  </button>
                  <div className={styles.tileActions}>
                    <button type="button" onClick={() => move(photo.key, -1)} disabled={saving || index === 0} aria-label="Mover a la izquierda" title="Mover a la izquierda">←</button>
                    <button type="button" onClick={() => move(photo.key, 1)} disabled={saving || index === photos.length - 1} aria-label="Mover a la derecha" title="Mover a la derecha">→</button>
                    <button type="button" onClick={() => makeMain(photo.key)} disabled={saving || index === 0} aria-label="Usar como principal" title="Usar como principal">★</button>
                    <button type="button" className={styles.danger} onClick={() => removePhoto(photo)} disabled={saving} aria-label="Quitar fotografía" title="Quitar fotografía">🗑</button>
                  </div>
                </li>
              ))}
              {photos.length < MAX_PHOTOS ? (
                <li
                  className={styles.addTile}
                  onDragOver={(event) => event.preventDefault()}
                  onDrop={(event) => { event.preventDefault(); if (!dragKey && event.dataTransfer.files.length) addFiles(event.dataTransfer.files); setDragKey(null) }}
                >
                  <button type="button" onClick={() => fileInputRef.current?.click()} disabled={saving}>
                    <span aria-hidden="true">＋</span>
                    Agregar fotos
                    <small>o arrástralas aquí</small>
                  </button>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept={ACCEPTED_TYPES.join(',')}
                    multiple
                    hidden
                    onChange={(event) => { if (event.target.files?.length) addFiles(event.target.files); event.target.value = '' }}
                  />
                </li>
              ) : null}
            </ul>

            {selected ? (
              <div className={styles.adjust}>
                <div
                  className={`${styles.adjustPreview} ${selected.fit === 'cover' ? styles.adjustPreviewCover : ''}`}
                  onPointerDown={(event) => { event.currentTarget.setPointerCapture(event.pointerId); setFocusFromPointer(event) }}
                  onPointerMove={(event) => { if (event.buttons) setFocusFromPointer(event) }}
                >
                  {selected.fit === 'contain' ? (
                    // eslint-disable-next-line @next/next/no-img-element -- decorative blurred backdrop, same as the public card
                    <img className={styles.adjustBackdrop} src={selected.url} alt="" draggable={false} />
                  ) : null}
                  {/* eslint-disable-next-line @next/next/no-img-element -- local previews (blob:) cannot use next/image */}
                  <img className={styles.adjustImage} src={selected.url} alt="Vista previa como se verá en la tarjeta" style={photoFraming(selected)} draggable={false} />
                  {selected.fit === 'cover' ? <span className={styles.focusDot} style={{ left: `${selected.focusX}%`, top: `${selected.focusY}%` }} aria-hidden="true" /> : null}
                </div>
                <div className={styles.adjustControls}>
                  <h4>Encuadre en la tarjeta</h4>
                  <div className={styles.segmented} role="radiogroup" aria-label="Encuadre">
                    <button type="button" role="radio" aria-checked={selected.fit === 'contain'} onClick={() => patchSelected({ fit: 'contain' })}>Foto completa</button>
                    <button type="button" role="radio" aria-checked={selected.fit === 'cover'} onClick={() => patchSelected({ fit: 'cover' })}>Llenar el marco</button>
                  </div>
                  {selected.fit === 'cover' ? (
                    <>
                      <p className={styles.hint}>Toca o arrastra sobre la foto para elegir qué parte se mantiene visible.</p>
                      <label>Horizontal<input type="range" min="0" max="100" value={selected.focusX} onChange={(event) => patchSelected({ focusX: Number(event.target.value) })} /></label>
                      <label>Vertical<input type="range" min="0" max="100" value={selected.focusY} onChange={(event) => patchSelected({ focusY: Number(event.target.value) })} /></label>
                      <button type="button" className={styles.linkButton} onClick={() => patchSelected({ focusX: 50, focusY: 50 })}>Centrar</button>
                    </>
                  ) : (
                    <p className={styles.hint}>Se muestra el perro completo, sin recortes, sobre un fondo difuminado de la misma foto.</p>
                  )}
                </div>
              </div>
            ) : (
              <p className={styles.hint}>Agrega al menos una fotografía.</p>
            )}
          </section>
        </div>

        <footer className={styles.footer}>
          <p className={styles.message} aria-live="polite">{message}</p>
          <div className={styles.footerActions}>
            <button type="button" className={styles.secondaryButton} onClick={requestClose} disabled={saving}>Cancelar</button>
            <button type="submit" className={styles.primaryButton} disabled={saving}>{saving ? 'Guardando…' : dog ? 'Guardar cambios' : 'Agregar cachorro'}</button>
          </div>
        </footer>
      </form>
    </dialog>
  )
}
