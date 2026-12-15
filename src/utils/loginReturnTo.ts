const LOGIN_RETURN_TO_KEY = "cogenesis_login_return_to";

const isInternalPath = (path: string | null): path is string =>
  path !== null && path.startsWith("/") && !path.startsWith("//");

export function saveLoginReturnTo(path: string | null): void {
  if (isInternalPath(path)) {
    sessionStorage.setItem(LOGIN_RETURN_TO_KEY, path);
  } else {
    sessionStorage.removeItem(LOGIN_RETURN_TO_KEY);
  }
}

export function consumeLoginReturnTo(): string | null {
  const path = sessionStorage.getItem(LOGIN_RETURN_TO_KEY);
  sessionStorage.removeItem(LOGIN_RETURN_TO_KEY);
  return isInternalPath(path) ? path : null;
}
