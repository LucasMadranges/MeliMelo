const INVITATION_DURATION = 7 * 24 * 60 * 60 * 1000

export const getInvitationExpiry = (invitedAt: Date) =>
    new Date(invitedAt.getTime() + INVITATION_DURATION)

export const isInvitationExpired = (invitedAt?: Date | null) =>
    !!invitedAt && getInvitationExpiry(invitedAt) < new Date()
