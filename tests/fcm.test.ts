import { describe, it, expect } from "vitest";
import { generateKeyPairSync, createVerify } from "crypto";
import { buildJwt, buildMessage, countSentToday, parseServiceAccount, sendPush, validatePush } from "../src/lib/fcm";

const { privateKey, publicKey } = generateKeyPairSync("rsa", {
  modulusLength: 2048,
  privateKeyEncoding: { type: "pkcs8", format: "pem" },
  publicKeyEncoding: { type: "spki", format: "pem" },
});

describe("fcm", () => {
  it("يتحقق من مدخلات الإشعار", () => {
    expect(validatePush({ title: "", body: "x", audience: "all" }).ok).toBe(false);
    expect(validatePush({ title: "a", body: "b", audience: "everyone" }).ok).toBe(false);
    expect(validatePush({ title: "a".repeat(61), body: "b", audience: "all" }).ok).toBe(false);
    const r = validatePush({ title: " إعلان ", body: "نص", audience: "level-1", route: "/evil" });
    expect(r.ok && r.value).toMatchObject({ title: "إعلان", audience: "level-1", route: "/announcements" });
    const ok = validatePush({ title: "a", body: "b", audience: "all", route: "/honor" });
    expect(ok.ok && ok.value.route).toBe("/honor");
  });

  it("يحسب إشعارات اليوم فقط", () => {
    const now = new Date("2026-11-30T12:00:00Z");
    const log = [
      { id: "1", title: "a", audience: "all" as const, sentAt: "2026-11-30T01:00:00Z" },
      { id: "2", title: "b", audience: "all" as const, sentAt: "2026-11-29T23:00:00Z" },
    ];
    expect(countSentToday(log, now)).toBe(1);
    expect(countSentToday(undefined, now)).toBe(0);
  });

  it("يبني رسالة موضوع بمسار آمن", () => {
    const m = buildMessage({ title: "t", body: "b", audience: "level-2", route: "/grades" });
    expect(m.message.topic).toBe("level-2");
    expect(m.message.data.route).toBe("/grades");
  });

  it("يقرأ حساب الخدمة ويرفض الناقص", () => {
    expect(parseServiceAccount(undefined)).toBeNull();
    expect(parseServiceAccount("not json")).toBeNull();
    expect(parseServiceAccount(JSON.stringify({ project_id: "p" }))).toBeNull();
    const sa = parseServiceAccount(JSON.stringify({ project_id: "p", client_email: "e@x", private_key: "k\\nz" }));
    expect(sa?.privateKey).toBe("k\nz");
  });

  it("يوقّع JWT صالحاً قابلاً للتحقق بالمفتاح العام", () => {
    const jwt = buildJwt({ projectId: "p", clientEmail: "svc@p.iam", privateKey }, 1000);
    const [h, c, s] = jwt.split(".");
    expect(JSON.parse(Buffer.from(c, "base64url").toString())).toMatchObject({ iss: "svc@p.iam", iat: 1000, exp: 4600 });
    const v = createVerify("RSA-SHA256");
    v.update(`${h}.${c}`);
    expect(v.verify(publicKey, s, "base64url")).toBe(true);
  });

  it("يرسل بتوثيق Bearer ويعيد المعرّف، ويفشل برسالة عربية", async () => {
    const sa = { projectId: "proj", clientEmail: "svc@p.iam", privateKey };
    const calls: { url: string; init?: RequestInit }[] = [];
    const okFetch = (async (url: string, init?: RequestInit) => {
      calls.push({ url, init });
      if (url.includes("oauth2")) return new Response(JSON.stringify({ access_token: "tok", expires_in: 3600 }), { status: 200 });
      return new Response(JSON.stringify({ name: "projects/proj/messages/1" }), { status: 200 });
    }) as unknown as typeof fetch;
    const id = await sendPush(sa, { title: "t", body: "b", audience: "all", route: "/" }, okFetch);
    expect(id).toBe("projects/proj/messages/1");
    const send = calls.find((c) => c.url.includes("messages:send"))!;
    expect((send.init!.headers as Record<string, string>).Authorization).toBe("Bearer tok");

    const badFetch = (async (url: string) =>
      url.includes("oauth2") ? new Response(JSON.stringify({ access_token: "t2", expires_in: 1 }), { status: 200 }) : new Response("{}", { status: 403 })) as unknown as typeof fetch;
    await expect(sendPush({ ...sa, projectId: "other" }, { title: "t", body: "b", audience: "all", route: "/" }, badFetch)).rejects.toThrow(/Firebase/);
  });
});
