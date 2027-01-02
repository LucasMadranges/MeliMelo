import type { HocuspocusProvider } from '@hocuspocus/provider'
import { Collaboration } from '@tiptap/extension-collaboration'
import { CollaborationCaret } from '@tiptap/extension-collaboration-caret'
import type { Me } from '~/composables/me.type'
import { getPersonColor, type Person } from './direct'
import { getPhotoUrl } from './photo'

// Curseur de l'autre, avec sa photo ou son initiale et son prénom
function renderCaret({ name, photoId, color }: Person): HTMLElement {
    const caret = document.createElement('span')
    caret.className = 'caret'
    caret.style.setProperty('--color', color)

    const label = document.createElement('span')
    label.className = 'label'
    const face = document.createElement(photoId ? 'img' : 'span')
    face.className = 'face'
    if (face instanceof HTMLImageElement) {
        face.src = getPhotoUrl(Number(photoId))
        face.alt = ''
    } else {
        face.textContent = name.charAt(0).toUpperCase()
    }
    label.append(face, name)
    caret.append(label)

    return caret
}

export function getDirectExtensions(
    provider: HocuspocusProvider,
    me: Me,
    isPrivate: boolean
) {
    const user: Person = {
        id: me.id,
        name: me.firstName,
        photoId: me.photoId,
        color: getPersonColor(me.id),
    }
    // Une autre de mes pages ouvertes n'est pas quelqu'un d'autre
    const isMe = (person: Record<string, unknown>) => person.id === me.id

    return [
        Collaboration.configure({
            document: provider.document,
            field: 'content',
        }),
        // Personne d'autre ne voit une page privée
        ...(isPrivate
            ? []
            : [
                  CollaborationCaret.configure({
                      provider,
                      user,
                      render: (person) =>
                          isMe(person)
                              ? document.createElement('span')
                              : renderCaret(person as Person),
                      selectionRender: (person) =>
                          isMe(person)
                              ? {}
                              : {
                                    style: `background-color: ${person.color}33`,
                                },
                  }),
              ]),
    ]
}
