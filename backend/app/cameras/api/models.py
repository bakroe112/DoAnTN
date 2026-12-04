from typing import Literal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field, model_validator


class SourceInput(BaseModel):
    model_config = ConfigDict(extra="forbid")
    source_type: Literal["rtsp", "onvif", "mjpeg"] = "rtsp"
    address: str = Field(min_length=1, max_length=2048)
    port: int | None = Field(default=None, ge=1, le=65535)
    path: str = Field(default="", max_length=1024)
    username: str = Field(default="", max_length=256)
    password: str = Field(default="", max_length=256)


class CreateCamera(BaseModel):
    model_config = ConfigDict(extra="forbid")
    group_id: UUID
    name: str = Field(min_length=1, max_length=80)
    source: SourceInput


class UpdateCamera(BaseModel):
    model_config = ConfigDict(extra="forbid")
    name: str | None = Field(default=None, min_length=1, max_length=80)
    enabled: bool | None = None
    source: SourceInput | None = None

    @model_validator(mode="after")
    def nonempty(self):
        if not self.model_fields_set or any(getattr(self, k) is None for k in self.model_fields_set):
            raise ValueError("Cần cung cấp thay đổi hợp lệ")
        return self


class TestCamera(BaseModel):
    model_config = ConfigDict(extra="forbid")
    group_id: UUID
    source: SourceInput
