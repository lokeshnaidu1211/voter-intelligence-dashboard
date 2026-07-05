import { Request, Response, NextFunction } from "express";
import { Voter } from "../src/types";

export type UserRole = "Admin" | "Manager" | "Volunteer" | "Read-Only";

/**
 * Utility to mask sensitive voter contact details for lower-privilege roles.
 */
export function maskVoterSensitiveData(voter: Voter, role: UserRole): Voter {
  if (role === "Admin" || role === "Manager") {
    return voter;
  }
  return {
    ...voter,
    phone: voter.phone ? voter.phone.replace(/.(?=.{4})/g, "*") : "••••••••••",
    email: voter.email ? voter.email.replace(/(?<=.)[^@](?=[^@]*?[^@]@)/g, "*") : "•••••@••••.•••",
    notes: voter.notes ? "Confidential logs protected under RBAC rules." : "",
  };
}

/**
 * Express middleware to enforce Role-Based Access Control (RBAC).
 * Evaluates the request method and path against the client's role.
 */
export function rbacMiddleware(req: Request, res: Response, next: NextFunction) {
  const roleHeader = req.headers["x-user-role"] as string;
  const role: UserRole = ["Admin", "Manager", "Volunteer", "Read-Only"].includes(roleHeader)
    ? (roleHeader as UserRole)
    : "Read-Only"; // Default to safest, lowest-privilege role

  const method = req.method;
  const path = req.path;

  // 1. READ ONLY / READS
  if (method === "GET") {
    // All roles can read, but we will mask sensitive data in route handlers
    return next();
  }

  // 2. ADMIN: Full access to all write operations
  if (role === "Admin") {
    return next();
  }

  // 3. READ-ONLY: Forbidden from performing any write, delete, or reset actions
  if (role === "Read-Only") {
    return res.status(403).json({
      success: false,
      error: {
        code: "PERMISSION_DENIED",
        message: `Your current session role (${role}) does not have permission to execute ${method} operations.`,
      },
    });
  }

  // 4. VOLUNTEER: Extremely restricted writes
  if (role === "Volunteer") {
    // Volunteer can add canvassing logs
    if (path === "/api/logs" && method === "POST") {
      return next();
    }
    // Volunteer can generate outreach scripts
    if (path === "/api/outreach-script" && method === "POST") {
      return next();
    }
    // Volunteer can update specific canvassing progress on voter profiles
    if (path.startsWith("/api/voters/") && method === "PUT") {
      // Validate that only allowed fields are being updated to prevent privilege escalation
      const allowedVolunteerFields = ["canvassStatus", "lastContacted", "notes", "supportScore"];
      const requestedFields = Object.keys(req.body);
      const isEscalationAttempt = requestedFields.some(
        (field) => !allowedVolunteerFields.includes(field) && field !== "id"
      );

      if (isEscalationAttempt) {
        return res.status(403).json({
          success: false,
          error: {
            code: "PRIVILEGE_ESCALATION_BLOCKED",
            message: `Volunteers are strictly forbidden from altering registration data (name, age, party, sector, address). You can only update canvass results.`,
          },
        });
      }
      return next();
    }

    // Deny all other actions
    return res.status(403).json({
      success: false,
      error: {
        code: "PERMISSION_DENIED",
        message: `Volunteers are forbidden from executing ${method} operations on ${path}.`,
      },
    });
  }

  // 5. MANAGER: Can write most data, but forbidden from deleting and database reset
  if (role === "Manager") {
    // Deny DB reset
    if (path === "/api/reset") {
      return res.status(403).json({
        success: false,
        error: {
          code: "PERMISSION_DENIED",
          message: "Managers do not possess administrative authority to reset the databases.",
        },
      });
    }

    // Deny voter deletion
    if (path.startsWith("/api/voters/") && method === "DELETE") {
      return res.status(403).json({
        success: false,
        error: {
          code: "PERMISSION_DENIED",
          message: "Managers do not have permission to delete voter profiles. Deletion is restricted to Admins.",
        },
      });
    }

    return next();
  }

  // Fallback default deny
  return res.status(403).json({
    success: false,
    error: {
      code: "PERMISSION_DENIED",
      message: "Access denied. Role validation failed.",
    },
  });
}
