import test from "node:test";
import assert from "node:assert/strict";
import {
  buildWardrobeImageUrl,
  detectImageMimeFromBytes,
  forgotPasswordSchema,
  isOwnedWardrobeImagePath,
  outfitPlanSchema,
  outfitSchema,
  resetPasswordSchema,
  resolveSafeOrigin,
  sanitizeRedirectPath,
  wardrobeItemSchema,
} from "./validators.ts";

test("detects JPEG, PNG, WebP, and rejects arbitrary non-image bytes", () => {
  const jpeg = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0, 0, 0, 0, 0, 0, 0, 0]);
  const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]);
  const webp = new Uint8Array([
    0x52, 0x49, 0x46, 0x46, 0, 0, 0, 0, 0x57, 0x45, 0x42, 0x50,
  ]);
  const text = new Uint8Array([0x3c, 0x73, 0x63, 0x72, 0x69, 0x70, 0x74, 0x3e, 0, 0, 0, 0]);

  assert.equal(detectImageMimeFromBytes(jpeg), "image/jpeg");
  assert.equal(detectImageMimeFromBytes(png), "image/png");
  assert.equal(detectImageMimeFromBytes(webp), "image/webp");
  assert.equal(detectImageMimeFromBytes(text), null);
});

test("validates wardrobeItemSchema and rejects invalid category", () => {
  const valid = wardrobeItemSchema.safeParse({
    name: "Ivory Oxford Shirt",
    category: "Tops",
    type: "Oxford Shirt",
    color: "Ivory",
    season: "Autumn",
    occasion: "Formal",
    image_url: "/api/wardrobe/image?path=user/pic.jpg",
  });
  assert.equal(valid.success, true);

  const invalid = wardrobeItemSchema.safeParse({
    name: "Mystery Item",
    category: "Hats",
    type: "Cap",
    color: "Ivory",
    season: "Autumn",
    occasion: "Casual",
    image_url: "/api/wardrobe/image?path=user/pic.jpg",
  });
  assert.equal(invalid.success, false);
});

test("validates outfitSchema and outfitPlanSchema UUIDs and dates", () => {
  const validOutfit = outfitSchema.safeParse({
    name: "Gallery Look",
    occasion: "Formal",
    season: "Autumn",
    is_favorite: true,
    top_id: "11111111-1111-4111-8111-111111111111",
    bottom_id: "22222222-2222-4222-8222-222222222222",
    footwear_id: "33333333-3333-4333-8333-333333333333",
  });
  assert.equal(validOutfit.success, true);

  const badDatePlan = outfitPlanSchema.safeParse({
    outfit_id: "11111111-1111-4111-8111-111111111111",
    planned_date: "11/29/2026",
  });
  assert.equal(badDatePlan.success, false);
});

test("validates forgotPasswordSchema and resetPasswordSchema", () => {
  assert.equal(
    forgotPasswordSchema.safeParse({ email: "user@example.com" }).success,
    true
  );
  assert.equal(
    forgotPasswordSchema.safeParse({ email: "not-an-email" }).success,
    false
  );

  const mismatched = resetPasswordSchema.safeParse({
    password: "NewPassword123",
    confirmPassword: "DifferentPassword",
  });
  assert.equal(mismatched.success, false);
  if (!mismatched.success) {
    assert.equal(mismatched.error.issues[0]?.message, "Passwords do not match.");
  }

  const tooShort = resetPasswordSchema.safeParse({
    password: "short",
    confirmPassword: "short",
  });
  assert.equal(tooShort.success, false);

  const validReset = resetPasswordSchema.safeParse({
    password: "NewPassword123",
    confirmPassword: "NewPassword123",
  });
  assert.equal(validReset.success, true);
});

test("sanitizes redirect paths and blocks open redirects", () => {
  assert.equal(sanitizeRedirectPath("/reset-password"), "/reset-password");
  assert.equal(
    sanitizeRedirectPath("/studio?edit=123"),
    "/studio?edit=123"
  );
  assert.equal(sanitizeRedirectPath("//evil.com"), "/dashboard");
  assert.equal(sanitizeRedirectPath("/\\evil.com"), "/dashboard");
  assert.equal(sanitizeRedirectPath("https://evil.com/phish"), "/dashboard");
  assert.equal(
    sanitizeRedirectPath("https://drobeiq.local/dashboard"),
    "/dashboard"
  );
  assert.equal(sanitizeRedirectPath("/ok\r\nLocation: evil"), "/dashboard");
});

test("enforces wardrobe image path ownership and rejects traversal", () => {
  const uid = "11111111-1111-4111-8111-111111111111";
  const validPath = `${uid}/abc-123.webp`;
  assert.equal(isOwnedWardrobeImagePath(validPath, uid), true);
  assert.equal(
    buildWardrobeImageUrl(validPath),
    `/api/wardrobe/image?path=${encodeURIComponent(validPath)}`
  );
  assert.equal(isOwnedWardrobeImagePath(`${uid}/../other/a.jpg`, uid), false);
  assert.equal(isOwnedWardrobeImagePath("other-user/a.jpg", uid), false);
  assert.equal(isOwnedWardrobeImagePath(`${uid}/nested/a.jpg`, uid), false);
  assert.equal(isOwnedWardrobeImagePath(`${uid}/a.svg`, uid), false);
});

test("rejects spoofed host/origin headers when resolving reset redirect origin", () => {
  const safe = resolveSafeOrigin({
    configuredSiteUrl: "https://drobeiq.vercel.app",
    requestOrigin: "https://attacker.example",
  });
  assert.equal(safe, "https://drobeiq.vercel.app");

  const localAllowed = resolveSafeOrigin({
    configuredSiteUrl: "https://drobeiq.vercel.app",
    requestOrigin: "http://localhost:3000",
  });
  assert.equal(localAllowed, "http://localhost:3000");
});
