"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.sanitizeOrderNotesForPublic = exports.parseStoredOrderNotes = exports.appendInternalOrderNote = exports.INTERNAL_ORDER_NOTE_PREFIX = void 0;
exports.INTERNAL_ORDER_NOTE_PREFIX = '[[CRM_INTERNAL_ORDER_NOTE]]';
const trimToNull = (value) => {
    const normalized = value.trim();
    return normalized.length > 0 ? normalized : null;
};
const encodeInternalOrderNote = (entry) => `${exports.INTERNAL_ORDER_NOTE_PREFIX}${JSON.stringify(entry)}`;
const appendInternalOrderNote = (existingNotes, note, actorIdentityUserId, createdAt = new Date()) => {
    const encodedNote = encodeInternalOrderNote({
        note,
        actorIdentityUserId: actorIdentityUserId ?? null,
        createdAt: createdAt.toISOString(),
    });
    const persistedNotes = trimToNull(existingNotes ?? '');
    return persistedNotes ? `${persistedNotes}\n${encodedNote}` : encodedNote;
};
exports.appendInternalOrderNote = appendInternalOrderNote;
const parseStoredOrderNotes = (notes) => {
    if (!notes) {
        return {
            customerNotes: null,
            internalNotes: [],
        };
    }
    const customerLines = [];
    const internalNotes = [];
    for (const line of notes.split(/\r?\n/)) {
        if (!line.startsWith(exports.INTERNAL_ORDER_NOTE_PREFIX)) {
            customerLines.push(line);
            continue;
        }
        const payload = line.slice(exports.INTERNAL_ORDER_NOTE_PREFIX.length);
        try {
            const parsed = JSON.parse(payload);
            if (typeof parsed.note === 'string' &&
                typeof parsed.createdAt === 'string') {
                internalNotes.push({
                    note: parsed.note,
                    createdAt: parsed.createdAt,
                    actorIdentityUserId: typeof parsed.actorIdentityUserId === 'string'
                        ? parsed.actorIdentityUserId
                        : null,
                });
                continue;
            }
        }
        catch {
        }
        customerLines.push(line);
    }
    const customerNotes = customerLines.join('\n').trim();
    return {
        customerNotes: customerNotes.length > 0 ? customerNotes : null,
        internalNotes,
    };
};
exports.parseStoredOrderNotes = parseStoredOrderNotes;
const sanitizeOrderNotesForPublic = (notes) => (0, exports.parseStoredOrderNotes)(notes).customerNotes;
exports.sanitizeOrderNotesForPublic = sanitizeOrderNotesForPublic;
