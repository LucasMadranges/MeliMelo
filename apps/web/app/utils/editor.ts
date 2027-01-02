import { mergeAttributes, Node } from '@tiptap/vue-3'
import { Highlight } from '@tiptap/extension-highlight'
import { TaskItem, TaskList } from '@tiptap/extension-list'
import { TableKit } from '@tiptap/extension-table'
import { Color, TextStyle } from '@tiptap/extension-text-style'
import { Placeholder } from '@tiptap/extensions'
import { StarterKit } from '@tiptap/starter-kit'
import { getPhotoUrl } from './photo'

export const highlightColors = [
    { value: null, label: 'Aucun' },
    { value: '#f9e3c4', label: 'Ambre' },
    { value: '#d9e9e5', label: 'Vert' },
    { value: '#f5dfdd', label: 'Rose' },
    { value: '#dde6f3', label: 'Bleu' },
    { value: '#e6def0', label: 'Violet' },
]

export const textColors = [
    { value: null, label: 'Noir' },
    { value: '#1f5c57', label: 'Vert' },
    { value: '#a35f0c', label: 'Ambre' },
    { value: '#a8322a', label: 'Rouge' },
    { value: '#2f5d8c', label: 'Bleu' },
    { value: '#6b4a8c', label: 'Violet' },
]

const Encadre = Node.create({
    name: 'encadre',
    group: 'block',
    content: 'block+',
    defining: true,
    parseHTML: () => [{ tag: 'div[data-encadre]' }],
    renderHTML: ({ HTMLAttributes }) => [
        'div',
        mergeAttributes(HTMLAttributes, { 'data-encadre': '' }),
        0,
    ],
})

// Seulement les photos envoyées dans l'app, jamais une adresse extérieure
const Photo = Node.create({
    name: 'photo',
    group: 'block',
    atom: true,
    addAttributes: () => ({
        photoId: {
            default: null,
            parseHTML: (element) => Number(element.dataset.photo),
            renderHTML: ({ photoId }) => ({
                'data-photo': photoId,
                src: getPhotoUrl(Number(photoId)),
            }),
        },
    }),
    parseHTML: () => [{ tag: 'img[data-photo]' }],
    renderHTML: ({ HTMLAttributes }) => [
        'img',
        mergeAttributes(HTMLAttributes, { alt: 'Photo' }),
    ],
})

// Ce qu'une page peut contenir
export const extensions = [
    StarterKit.configure({
        // Le titre 1 est celui de la page
        heading: { levels: [2, 3] },
        code: false,
        codeBlock: false,
        // Remplacé par celui de l'écriture à deux
        undoRedo: false,
        link: {
            defaultProtocol: 'https',
            HTMLAttributes: {
                target: '_blank',
                rel: 'noopener noreferrer',
            },
        },
    }),
    TaskList,
    TaskItem.configure({ nested: true }),
    TableKit.configure({ table: { renderWrapper: true } }),
    TextStyle,
    Color,
    Highlight.configure({ multicolor: true }),
    Placeholder.configure({ placeholder: 'Écris ici…' }),
    Encadre,
    Photo,
]
