/**
 * Audit Log Service
 * Records all mutations for traceability.
 */
export async function createAuditLog(prisma, { userId, action, entity, entityId, oldValue, newValue, ipAddress }) {
  try {
    await prisma.auditLog.create({
      data: {
        userId,
        action,
        entity,
        entityId,
        oldValue: oldValue ? JSON.parse(JSON.stringify(oldValue)) : null,
        newValue: newValue ? JSON.parse(JSON.stringify(newValue)) : null,
        ipAddress: ipAddress || null,
      },
    });
  } catch (err) {
    // Audit log failures should never block the main operation
    console.error('Audit log write failed:', err.message);
  }
}
