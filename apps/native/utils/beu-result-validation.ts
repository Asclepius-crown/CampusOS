import { z } from "zod";

export const BEU_BASE_URL = "https://beu-bih.ac.in";
export const BEU_API_BASE = `${BEU_BASE_URL}/backend/v1`;
export const BEU_TURNSTILE_SITEKEY = "0x4AAAAAADn09PiriH4xxgIz";

const stringField = (fallback = "") =>
  z
    .union([z.string(), z.number()])
    .nullable()
    .optional()
    .transform((value) => (value === null || value === undefined ? fallback : String(value)));

const scoreValueField = z
  .union([z.string(), z.number()])
  .nullable()
  .optional()
  .transform((value) => (value === null || value === undefined ? "-" : value));

export const BeuExamItemSchema = z.object({
  id: z.coerce.number(),
  courseid: z.coerce.number(),
  examName: z.string().min(1),
  publishDate: stringField(""),
  session: stringField(""),
  batchYear: stringField(""),
  semId: z.coerce.number(),
  examHeld: stringField(""),
  examId: z.union([z.string(), z.number()]).transform((value) => String(value)),
});

export const BeuCourseExamsSchema = z.object({
  courseid: z.coerce.number(),
  courseName: z.string().min(1),
  exams: z.array(BeuExamItemSchema),
});

export const BeuCourseExamsArraySchema = z.array(BeuCourseExamsSchema);

export const BeuSubjectResultSchema = z.object({
  code: stringField("-"),
  name: stringField("-"),
  ese: scoreValueField,
  ia: scoreValueField,
  total: scoreValueField,
  grade: stringField("-"),
  credit: scoreValueField,
});

export const BeuStudentResultSchema = z.object({
  exam_held: stringField(""),
  redg_no: z
    .union([z.string(), z.number()])
    .transform((v) => String(v).trim())
    .refine(Boolean),
  name: z.string().trim().min(1),
  father_name: stringField(""),
  mother_name: stringField(""),
  college_code: stringField(""),
  college_name: stringField(""),
  course_code: stringField(""),
  course: stringField(""),
  theorySubjects: z.array(BeuSubjectResultSchema),
  practicalSubjects: z
    .array(BeuSubjectResultSchema)
    .nullable()
    .optional()
    .transform((value) => value ?? undefined),
  sgpa: z
    .array(z.union([z.string(), z.number(), z.null()]))
    .nullable()
    .optional()
    .transform((value) => value ?? []),
  cgpa: z
    .union([z.string(), z.number(), z.null()])
    .optional()
    .transform((v) => v ?? null),
  fail_any: z.string().nullable().optional(),
});

export const BeuTokenResponseSchema = z.object({
  token: z.string().min(1).optional(),
  message: z.string().optional(),
});

export const BeuResultResponseSchema = z.object({
  status: z.number().optional(),
  message: z.string().optional(),
  data: BeuStudentResultSchema.optional(),
});

export const TurnstileBridgeMessageSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("ready") }),
  z.object({ type: z.literal("token"), token: z.string().min(1) }),
  z.object({ type: z.literal("expired") }),
  z.object({ type: z.literal("error"), message: z.string().optional() }),
]);

export type BeuExamItem = z.infer<typeof BeuExamItemSchema>;
export type BeuCourseExams = z.infer<typeof BeuCourseExamsSchema>;
export type BeuSubjectResult = z.infer<typeof BeuSubjectResultSchema>;
export type BeuStudentResult = z.infer<typeof BeuStudentResultSchema>;
export type TurnstileBridgeMessage = z.infer<typeof TurnstileBridgeMessageSchema>;

export function buildTurnstileHtml(sitekey: string = BEU_TURNSTILE_SITEKEY): string {
  if (!/^[a-zA-Z0-9_-]+$/.test(sitekey)) {
    throw new Error("Invalid Turnstile sitekey.");
  }

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta
    http-equiv="Content-Security-Policy"
    content="default-src 'none'; script-src 'unsafe-inline' https://challenges.cloudflare.com; frame-src https://challenges.cloudflare.com; style-src 'unsafe-inline'; connect-src https://challenges.cloudflare.com;"
  />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
  <script src="https://challenges.cloudflare.com/turnstile/v0/api.js?onload=onTurnstileLoad" async defer></script>
  <style>
    * { box-sizing: border-box; }
    html, body {
      margin: 0;
      padding: 0;
      width: 100%;
      height: 100%;
      background: transparent;
      display: flex;
      align-items: center;
      justify-content: center;
      overflow: hidden;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
    }
    #turnstile-wrap {
      display: flex;
      align-items: center;
      justify-content: center;
      min-height: 68px;
    }
    .status {
      font-size: 12px;
      color: #5C5C5C;
      text-align: center;
    }
  </style>
</head>
<body>
  <div id="turnstile-wrap">
    <div id="turnstile-container"></div>
  </div>
  <script>
    function post(payload) {
      if (window.ReactNativeWebView && window.ReactNativeWebView.postMessage) {
        window.ReactNativeWebView.postMessage(JSON.stringify(payload));
      }
    }
    var widgetId = null;
    window.onTurnstileLoad = function () {
      try {
        widgetId = turnstile.render("#turnstile-container", {
          sitekey: "${sitekey}",
          theme: "light",
          callback: function (token) {
            post({ type: "token", token: token });
          },
          "expired-callback": function () {
            post({ type: "expired" });
          },
          "error-callback": function () {
            post({ type: "error" });
          }
        });
        post({ type: "ready" });
      } catch (e) {
        post({ type: "error", message: String(e) });
      }
    };
    window.resetTurnstile = function () {
      if (typeof turnstile !== "undefined" && widgetId !== null) {
        turnstile.reset(widgetId);
      }
    };
  </script>
</body>
</html>`;
}
