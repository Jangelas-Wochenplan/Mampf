import { describe, expect, it } from "vitest";
import { isPublicIpAddress } from "./public-network";

describe("isPublicIpAddress", () => {
  it("rejects private, link-local, and special-use IPv4 ranges", () => {
    for (const address of [
      "10.1.2.3",
      "127.0.0.1",
      "169.254.169.254",
      "172.20.0.1",
      "192.168.1.1",
      "192.0.0.1",
      "192.0.2.8",
      "198.18.0.1",
      "203.0.113.4",
    ]) {
      expect(isPublicIpAddress(address), address).toBe(false);
    }
    expect(isPublicIpAddress("192.0.0.9")).toBe(true);
    expect(isPublicIpAddress("8.8.8.8")).toBe(true);
  });

  it("only accepts public IPv6 unicast addresses", () => {
    for (const address of [
      "::1",
      "::ffff:8.8.8.8",
      "fd00::1",
      "fe80::1",
      "2001:db8::1",
      "2001:2::1",
      "2002::1",
    ]) {
      expect(isPublicIpAddress(address), address).toBe(false);
    }
    expect(isPublicIpAddress("2606:4700:4700::1111")).toBe(true);
  });
});
