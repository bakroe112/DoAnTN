//  Barrel export - import tu day de dung care group service

export * from "./groups"
export * from "./members"
export * from "./elderly"
export * from "./invitations"
export * from "./profiles"

import * as groups from "./groups"
import * as members from "./members"
import * as elderly from "./elderly"
import * as invitations from "./invitations"
import * as profiles from "./profiles"

export const careGroupService = {
  ...groups,
  ...members,
  ...elderly,
  ...invitations,
  ...profiles,
}
