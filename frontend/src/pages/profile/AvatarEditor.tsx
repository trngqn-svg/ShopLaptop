import { useMutation } from '@tanstack/react-query'
import { useRef } from 'react'
import { deleteAvatar, setAvatar } from '../../api/profile'
import { Avatar } from '../../components/Avatar'
import { Button } from '../../components/Button'
import { useAuth } from '../../hooks/useAuth'
import { useToast } from '../../hooks/useToast'
import { toAvatarDataUrl } from '../../lib/avatarImage'
import { errorMessage } from '../../lib/problem'
import type { UserDto } from '../../types/auth'

export function AvatarEditor({ user }: { user: UserDto }) {
  const { updateUser } = useAuth()
  const showToast = useToast()
  const inputRef = useRef<HTMLInputElement>(null)
  const onError = (error: unknown) => showToast({ tone: 'error', title: 'Your picture wasn’t changed', detail: errorMessage(error) })

  const upload = useMutation({
    mutationFn: async (file: File) => setAvatar(await toAvatarDataUrl(file)),
    onSuccess: (updated) => {
      updateUser(updated)
      showToast({ title: 'Picture updated' })
    },
    onError,
  })
  const remove = useMutation({
    mutationFn: deleteAvatar,
    onSuccess: () => {
      updateUser({ ...user, avatar: null })
      showToast({ title: 'Picture removed' })
    },
    onError,
  })
  const busy = upload.isPending || remove.isPending

  return (
    <div className="flex items-center gap-4">
      <Avatar name={user.fullName} src={user.avatar} size="lg" />
      <div className="flex flex-col gap-2">
        <div className="flex flex-wrap gap-2">
          <input
            ref={inputRef}
            type="file"
            accept="image/*"
            hidden
            onChange={(e) => {
              const file = e.target.files?.[0]
              e.target.value = '' // so choosing the same file again still fires
              if (file) upload.mutate(file)
            }}
          />
          <Button variant="secondary" loading={upload.isPending} disabled={remove.isPending} onClick={() => inputRef.current?.click()}>
            {user.avatar ? 'Change picture' : 'Upload picture'}
          </Button>
          {user.avatar && (
            <Button variant="dangerGhost" loading={remove.isPending} disabled={upload.isPending} onClick={() => remove.mutate()}>
              Remove
            </Button>
          )}
        </div>
        <p className="text-xs text-ink-muted" aria-live="polite">{busy ? 'Saving…' : 'We use the middle of the picture, cropped to a square.'}</p>
      </div>
    </div>
  )
}
