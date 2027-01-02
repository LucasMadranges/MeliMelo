import { describe, expect, it } from 'vitest'
import { readSharing } from './sharing'

const wrap = (type: string, rest = '') =>
    `<?xml version="1.0"?><multistatus xmlns="DAV:"><response><propstat><prop>
    <resourcetype><collection/><calendar xmlns="urn:ietf:params:xml:ns:caldav"/>${type}</resourcetype>${rest}
    </prop></propstat></response></multistatus>`

const invite = `<cs:invite>
    <cs:organizer><href>/1/principal/</href><cs:common-name>Camille</cs:common-name></cs:organizer>
    <cs:user><href>mailto:Alex@exemple.fr</href><cs:common-name>Alex &amp; Co</cs:common-name><cs:invite-accepted/></cs:user>
    <cs:user><href>mailto:lou@exemple.fr</href><cs:invite-noresponse/></cs:user>
</cs:invite>`

describe('readSharing', () => {
    it('reconnaît un calendrier à soi', () => {
        expect(readSharing(wrap(''))).toEqual({
            isShared: false,
            isOwner: true,
            isReadOnly: false,
            organizer: null,
            people: [],
        })
    })

    it('lit les personnes invitées', () => {
        expect(readSharing(wrap('<cs:shared-owner/>', invite))).toMatchObject({
            isShared: true,
            isOwner: true,
            people: [
                { email: 'alex@exemple.fr', name: 'Alex & Co', accepted: true },
                { email: 'lou@exemple.fr', name: null, accepted: false },
            ],
        })
    })

    it('reconnaît un calendrier reçu, en lecture seule', () => {
        const rights = (name: string) =>
            `<current-user-privilege-set><privilege><read/></privilege><privilege><${name}/></privilege></current-user-privilege-set>`

        expect(
            readSharing(wrap('<cs:shared/>', invite + rights('read-acl')))
        ).toMatchObject({
            isShared: true,
            isOwner: false,
            isReadOnly: true,
            organizer: 'Camille',
        })
        expect(readSharing(wrap('', rights('write'))).isReadOnly).toBe(false)
        expect(readSharing(wrap('', rights('all'))).isReadOnly).toBe(false)
    })
})
