import {
  appendInternalOrderNote,
  parseStoredOrderNotes,
  sanitizeOrderNotesForPublic,
} from '../src/modules/order/order-notes.util';

describe('order-notes util', () => {
  it('preserves customer notes while appending internal notes', () => {
    const storedNotes = appendInternalOrderNote(
      'Please deliver before 3 PM.',
      'Attach launch card.',
      'user_123',
      new Date('2025-01-15T10:30:00.000Z'),
    );

    const parsed = parseStoredOrderNotes(storedNotes);

    expect(parsed.customerNotes).toBe('Please deliver before 3 PM.');
    expect(parsed.internalNotes).toEqual([
      {
        note: 'Attach launch card.',
        actorIdentityUserId: 'user_123',
        createdAt: '2025-01-15T10:30:00.000Z',
      },
    ]);
  });

  it('removes internal markers from public notes', () => {
    const storedNotes = appendInternalOrderNote(
      'Ring the side bell on arrival.',
      'Pickup shelf C2.',
      'user_456',
      new Date('2025-01-16T08:15:00.000Z'),
    );

    expect(sanitizeOrderNotesForPublic(storedNotes)).toBe(
      'Ring the side bell on arrival.',
    );
  });

  it('keeps malformed marker lines visible instead of dropping them', () => {
    const storedNotes =
      'Customer note\n[[CRM_INTERNAL_ORDER_NOTE]]{"invalid":true}';

    const parsed = parseStoredOrderNotes(storedNotes);

    expect(parsed.customerNotes).toBe(storedNotes);
    expect(parsed.internalNotes).toEqual([]);
  });
});
