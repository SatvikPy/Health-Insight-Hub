import { setAuthTokenGetter } from "@workspace/api-client-react";

export function configureApi() {
  setAuthTokenGetter(() => {
    return localStorage.getItem("accessToken");
  });
}
