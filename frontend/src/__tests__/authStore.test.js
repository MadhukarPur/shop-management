import { describe, it, expect, beforeEach } from "vitest";
import { useAuthStore } from "../store/authStore";

const MOCK_STAFF = {
  id: 1,
  username: "admin",
  role: "ADMIN",
  first_name: "Admin",
  last_name: "User",
};

describe("authStore", () => {
  beforeEach(() => {
    useAuthStore.setState({ token: null, staff: null });
  });

  it("has null token and staff initially", () => {
    const { token, staff } = useAuthStore.getState();
    expect(token).toBeNull();
    expect(staff).toBeNull();
  });

  it("setAuth stores token and staff", () => {
    useAuthStore.getState().setAuth("my-token", MOCK_STAFF);
    const state = useAuthStore.getState();
    expect(state.token).toBe("my-token");
    expect(state.staff).toEqual(MOCK_STAFF);
  });

  it("clearAuth resets to null", () => {
    useAuthStore.getState().setAuth("my-token", MOCK_STAFF);
    useAuthStore.getState().clearAuth();
    const state = useAuthStore.getState();
    expect(state.token).toBeNull();
    expect(state.staff).toBeNull();
  });

  it("setAuth overwrites previous auth", () => {
    useAuthStore.getState().setAuth("token-one", MOCK_STAFF);
    useAuthStore.getState().setAuth("token-two", { ...MOCK_STAFF, username: "manager" });
    const state = useAuthStore.getState();
    expect(state.token).toBe("token-two");
    expect(state.staff.username).toBe("manager");
  });

  it("exposes setAuth and clearAuth actions", () => {
    const state = useAuthStore.getState();
    expect(typeof state.setAuth).toBe("function");
    expect(typeof state.clearAuth).toBe("function");
  });
});
