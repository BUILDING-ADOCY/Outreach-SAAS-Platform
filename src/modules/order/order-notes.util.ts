export const INTERNAL_ORDER_NOTE_PREFIX = '[[CRM_INTERNAL_ORDER_NOTE]]';

export interface StoredInternalOrderNote {
  note: string;
  actorIdentityUserId: string | null;
  createdAt: string;
}

export interface ParsedOrderNotes {
  customerNotes: string | null;
  internalNotes: StoredInternalOrderNote[];
}

const trimToNull = (value: string): string | null => {
  const normalized = value.trim();
  return normalized.length > 0 ? normalized : null;
};

const encodeInternalOrderNote = (entry: StoredInternalOrderNote): string =>
  `${INTERNAL_ORDER_NOTE_PREFIX}${JSON.stringify(entry)}`;

export const appendInternalOrderNote = (
  existingNotes: string | null,
  note: string,
  actorIdentityUserId?: string | null,
  createdAt = new Date(),
): string => {
  const encodedNote = encodeInternalOrderNote({
    note,
    actorIdentityUserId: actorIdentityUserId ?? null,
    createdAt: createdAt.toISOString(),
  });
  const persistedNotes = trimToNull(existingNotes ?? '');

  return persistedNotes ? `${persistedNotes}\n${encodedNote}` : encodedNote;
};

export const parseStoredOrderNotes = (
  notes: string | null,
): ParsedOrderNotes => {
  if (!notes) {
    return {
      customerNotes: null,
      internalNotes: [],
    };
  }

  const customerLines: string[] = [];
  const internalNotes: StoredInternalOrderNote[] = [];

  for (const line of notes.split(/\r?\n/)) {
    if (!line.startsWith(INTERNAL_ORDER_NOTE_PREFIX)) {
      customerLines.push(line);
      continue;
    }

    const payload = line.slice(INTERNAL_ORDER_NOTE_PREFIX.length);

    try {
      const parsed = JSON.parse(payload) as Partial<StoredInternalOrderNote>;

      if (
        typeof parsed.note === 'string' &&
        typeof parsed.createdAt === 'string'
      ) {
        internalNotes.push({
          note: parsed.note,
          createdAt: parsed.createdAt,
          actorIdentityUserId:
            typeof parsed.actorIdentityUserId === 'string'
              ? parsed.actorIdentityUserId
              : null,
        });
        continue;
      }
    } catch {
      // Treat malformed marker lines as public notes so data is not lost.
    }

    customerLines.push(line);
  }

  const customerNotes = customerLines.join('\n').trim();

  return {
    customerNotes: customerNotes.length > 0 ? customerNotes : null,
    internalNotes,
  };
};

export const sanitizeOrderNotesForPublic = (notes: string | null) =>
  parseStoredOrderNotes(notes).customerNotes;
