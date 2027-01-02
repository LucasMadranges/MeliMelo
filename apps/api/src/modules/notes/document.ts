import * as Y from 'yjs'
import type { ContentNode, PageContent } from './content'

// Titre et contenu d'une page, sortis du document partagé
export interface PageDocument {
    title: string
    content: PageContent
}

const MAX_TITLE = 200

// Même écriture que l'éditeur : un texte et sa mise en forme, sans les
// attributs vides
function toText(nodes: ContentNode[]): Y.XmlText {
    const text = new Y.XmlText()
    text.applyDelta(
        nodes.map(({ text, marks = [] }) => ({
            insert: text,
            attributes: Object.fromEntries(
                marks.map(({ type, attrs = {} }) => [type, attrs])
            ),
        }))
    )

    return text
}

function toElements(nodes: ContentNode[] = []): (Y.XmlElement | Y.XmlText)[] {
    const elements: (Y.XmlElement | Y.XmlText)[] = []
    let sentence: ContentNode[] = []

    const endSentence = () => {
        if (sentence.length) elements.push(toText(sentence))
        sentence = []
    }

    for (const node of nodes) {
        if (node.text !== undefined) {
            sentence.push(node)
            continue
        }

        endSentence()
        const element = new Y.XmlElement<Record<string, any>>(node.type)
        for (const [name, value] of Object.entries(node.attrs ?? {})) {
            if (value !== null) element.setAttribute(name, value)
        }
        element.insert(0, toElements(node.content))
        elements.push(element as Y.XmlElement)
    }
    endSentence()

    return elements
}

export function toDocument(title: string, content: PageContent): Y.Doc {
    const document = new Y.Doc()
    document.getText('title').insert(0, title)
    document.getXmlFragment('content').insert(0, toElements(content.content))

    return document
}

function toNodes(parent: Y.XmlFragment): ContentNode[] {
    return parent.toArray().flatMap((child): ContentNode[] => {
        if (child instanceof Y.XmlText) {
            const delta = child.toDelta() as {
                insert: string
                attributes?: Record<string, Record<string, unknown>>
            }[]

            return delta.map(({ insert, attributes = {} }) => {
                const marks = Object.entries(attributes).map(
                    ([type, attrs]) => ({
                        type,
                        ...(Object.keys(attrs).length && { attrs }),
                    })
                )

                return {
                    type: 'text',
                    text: insert,
                    ...(marks.length && { marks }),
                }
            })
        }
        if (!(child instanceof Y.XmlElement)) return []

        const attrs = child.getAttributes() as Record<string, unknown>
        const content = toNodes(child)

        return [
            {
                type: child.nodeName,
                ...(Object.keys(attrs).length && { attrs }),
                ...(content.length && { content }),
            },
        ]
    })
}

export function readDocument(document: Y.Doc): PageDocument {
    const blocks = toNodes(document.getXmlFragment('content'))

    // L'éditeur ajoute une ligne vide à la fin : ce n'est pas une modification
    while (blocks.at(-1)?.type === 'paragraph' && !blocks.at(-1)?.content) {
        blocks.pop()
    }

    return {
        title: document.getText('title').toJSON().trim().slice(0, MAX_TITLE),
        content: {
            type: 'doc',
            content: blocks.length ? blocks : [{ type: 'paragraph' }],
        },
    }
}
