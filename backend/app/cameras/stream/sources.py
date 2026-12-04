from ipaddress import ip_address, ip_network
from urllib.parse import quote, unquote, urlsplit, urlunsplit

from fastapi import HTTPException

from ..api.models import SourceInput


def source_url(source: SourceInput, allowed_networks: str) -> str:
    address = source.address.strip()
    scheme = "http" if source.source_type == "mjpeg" else source.source_type
    try:
        parsed = urlsplit(address if "://" in address else f"{scheme}://{address}")
        allowed_schemes = {"http", "https"} if scheme == "http" else {scheme, "rtsps"} if scheme == "rtsp" else {scheme}
        if parsed.scheme not in allowed_schemes or parsed.fragment or not parsed.hostname:
            raise ValueError()
        host = ip_address(parsed.hostname)
        networks = [ip_network(value.strip()) for value in allowed_networks.split(",") if value.strip()]
        if host.is_loopback or host.is_link_local or host.is_multicast or host.is_unspecified:
            raise ValueError()
        if not any(host in network for network in networks):
            raise ValueError()
        port = source.port or parsed.port
        username = source.username or unquote(parsed.username or "")
        password = source.password or unquote(parsed.password or "")
        auth = f"{quote(username, safe='')}:{quote(password, safe='')}@" if username or password else ""
        host_text = f"[{host}]" if host.version == 6 else str(host)
        netloc = f"{auth}{host_text}{f':{port}' if port else ''}"
        path = source.path.strip() or parsed.path
        # Paths pasted from phone apps often include query parameters.
        if source.path.strip():
            path_parts = urlsplit(path if path.startswith("/") else f"/{path}")
            if path_parts.fragment:
                raise ValueError()
            path, query = path_parts.path, path_parts.query
        else:
            query = parsed.query
        return urlunsplit((parsed.scheme, netloc, path, query, ""))
    except (ValueError, TypeError):
        raise HTTPException(422, "Địa chỉ không hợp lệ. Dùng IP trong mạng camera được phép và URL đúng loại kết nối.") from None


def source_cipher(key: str):
    from cryptography.fernet import Fernet
    try:
        return Fernet(key.encode())
    except (ValueError, TypeError):
        raise HTTPException(503, "CAMERA_SOURCE_KEY chưa được cấu hình hợp lệ") from None
