import ParentAuditLog from "../models/parentAuditLog.model.js"

// Best-effort audit logging. Never let a logging failure break the request.
export const logParentAction = async (req, parentId, action, { targetType, targetId, meta } = {}) => {
  try {
    await ParentAuditLog.create({
      parentId,
      action,
      targetType,
      targetId: targetId ? String(targetId) : undefined,
      meta,
      ip: req?.ip || req?.socket?.remoteAddress,
      userAgent: typeof req?.headers?.["user-agent"] === "string" ? req.headers["user-agent"].slice(0, 300) : undefined
    })
  } catch (error) {
    console.error("[parentAudit] failed to write log:", error && error.message)
  }
}

export default logParentAction
