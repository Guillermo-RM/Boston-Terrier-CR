'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { DogPhotoFrame } from '@/components/catalog/DogPhotoFrame'
import { formatAge, formatPrice } from '@/lib/dog-display'
import type { DogView } from '@/lib/repositories/dogs'
import styles from '../../admin.module.css'
import { DogEditor } from './DogEditor'

type Mode = 'Cachorros' | 'Vendidos'

/** null = editor closed, 'new' = adding a dog, otherwise the dog being edited. */
type EditorState = null | 'new' | DogView

export function DogsTab({ dogs, mode }: Readonly<{ dogs: DogView[]; mode: Mode }>) {
  const router = useRouter()
  const [editor, setEditor] = useState<EditorState>(null)
  const [message, setMessage] = useState('')

  async function remove(dog: DogView) {
    if (!confirm(`¿Eliminar a ${dog.name} y sus imágenes?`)) return
    const response = await fetch(`/api/admin/dogs/${dog.id}`, { method: 'DELETE' })
    const result = await response.json()
    setMessage(response.ok ? 'Registro eliminado.' : result.error?.message)
    if (response.ok) router.refresh()
  }

  async function setSold(dog: DogView, sold: boolean) {
    const response = await fetch(`/api/admin/dogs/${dog.id}`, {
      method: 'PUT', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...dog, sold, available: sold ? false : dog.available }),
    })
    if (response.ok) router.refresh()
  }

  const editingDog = editor && editor !== 'new' ? editor : null

  return (
    <div className={styles.workspace}>
      <section className={styles.listPanel}>
        <div className={styles.sectionTitle}>
          <div><p className={styles.eyebrow}>Inventario</p><h2>{mode} <small className={styles.count}>{dogs.length}</small></h2></div>
          {mode !== 'Vendidos' ? <button className={styles.primaryButton} onClick={() => setEditor('new')}>＋ Agregar cachorro</button> : null}
        </div>
        <p className={styles.message} aria-live="polite">{message}</p>
        <div className={styles.cardGrid}>
          {dogs.map((dog) => (
            <article className={styles.dogCard} key={dog.id}>
              <DogPhotoFrame photo={dog.photos[0]} alt={dog.name} sizes="(max-width: 700px) 100vw, 320px" />
              <div className={styles.dogBody}>
                <h3>{dog.name}</h3>
                <p>{dog.breed} · {dog.gender} · {formatAge(dog.daysOld) ?? 'Sin edad'} · {dog.photos.length} {dog.photos.length === 1 ? 'foto' : 'fotos'}</p>
                <strong>{formatPrice(dog.price) ?? 'Sin precio'}</strong>
                <div className={styles.actions}>
                  {mode !== 'Vendidos' ? <button onClick={() => setEditor(dog)}>Editar</button> : null}
                  <button onClick={() => setSold(dog, !dog.sold)}>{dog.sold ? 'Quitar de vendidos' : 'Marcar vendido'}</button>
                  <button className={styles.danger} onClick={() => remove(dog)}>Eliminar</button>
                </div>
              </div>
            </article>
          ))}
          {!dogs.length ? <p className={styles.empty}>No hay registros en esta sección.</p> : null}
        </div>
      </section>
      {editor ? (
        <DogEditor
          key={editingDog?.id ?? 'new'}
          dog={editingDog}
          onClose={() => setEditor(null)}
          onSaved={() => { setEditor(null); setMessage(editingDog ? 'Cambios guardados.' : 'Cachorro agregado.'); router.refresh() }}
        />
      ) : null}
    </div>
  )
}
