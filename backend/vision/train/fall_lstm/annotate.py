"""Local browser video review; no labels or identities are inferred automatically."""
from __future__ import annotations

import argparse
import copy
import json
import mimetypes
import secrets
import threading
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import parse_qs, urlparse

from .data import load_manifest, validate_annotations, write_json


HTML = r'''<!doctype html><html lang="vi"><meta charset="utf-8">
<title>Gán nhãn video ngã</title><style>
body{font:16px system-ui;background:#f5f6f8;color:#172032;margin:24px;max-width:1250px}
main{display:grid;grid-template-columns:minmax(300px,3fr) minmax(310px,2fr);gap:24px}
video{width:100%;max-height:68vh;background:#111}input,button,select,textarea{font:inherit;padding:8px;margin:5px 0}
input[type=text],textarea{box-sizing:border-box;width:100%}label{display:block;margin-top:8px}
button{cursor:pointer}small{display:block;color:#526175}#message{white-space:pre-wrap;color:#a22717}
fieldset{border:1px solid #ccd3df;background:white;margin-top:12px}#name{overflow-wrap:anywhere}
</style><h1>Gán nhãn diễn biến ngã và nhóm dữ liệu</h1>
<p>Chỉ dùng video gốc. Nhóm phải nối các clip cùng người hoặc cùng lần quay, kể cả khác góc camera.
Tên file chỉ là gợi ý, không xác nhận danh tính.</p>
<div><select id="category"><option value="">Hai lớp</option><option value="1">Fall</option><option value="0">No_Fall</option></select>
<label style="display:inline"><input id="pending" type="checkbox" checked> Chưa duyệt</label>
<input id="query" placeholder="Lọc tên video" style="width:240px"><button onclick="filter()">Lọc</button>
<button onclick="move(-1)">← Trước</button><button onclick="move(1)">Sau →</button> <span id="count"></span></div>
<main><section><h3 id="name"></h3><video id="video" controls preload="metadata"></video>
<p>Thời gian: <b id="time">0.000</b> giây. Phím ←/→ lùi/tiến 1/15 giây; dấu cách phát/dừng khi đang chọn video.</p>
<button onclick="step(-1)">−1/15 s</button><button onclick="step(1)">+1/15 s</button>
<fieldset><legend>Đoạn ngã (chỉ lớp Fall)</legend>
<small>Bắt đầu ngay trước khi mất thăng bằng; kết thúc khi chạm đất/ghế và hoàn tất chuyển động rơi.
Đánh dấu diễn biến, không đánh dấu toàn bộ thời gian nằm. Cửa sổ 2 giây phải chứa cả hai mốc.</small>
<button onclick="markStart()">Lấy thời gian bắt đầu</button><input id="start" type="number" min="0" step="0.001" style="width:110px">
<button onclick="addEvent()">Lấy kết thúc và thêm</button>
<textarea id="events" rows="4" aria-label="Danh sách đoạn ngã JSON">[]</textarea>
<small>Nhiều lần ngã: thêm từng đoạn. Có thể sửa JSON theo dạng [{"start":1.2,"end":2.1}].</small></fieldset>
</section><section>
<label>Nhóm đã xác minh (group_id)<input id="group" type="text" placeholder="Ví dụ nguoi_01_dot_quay_A"></label>
<small id="suggestion"></small>
<label>Người đã xác minh (subject_id, tùy chọn)<input id="subject" type="text"></label>
<label>Lần quay đã xác minh (session_id, tùy chọn)<input id="session" type="text"></label>
<small>subject_id/session_id sẽ tự nối các nhóm liên quan để tránh trùng giữa train/validation/test.</small>
<label><input id="groupReviewed" type="checkbox"> Đã kiểm tra nhóm/người/lần quay</label>
<label>ID người cần học (track_id, tùy chọn)<input id="track" type="number" min="0" step="1"></label>
<small>Nếu cache có nhiều ID, cần chọn đúng người bằng video có hiển thị ID. Chạy lệnh sau từ thư mục backend:</small>
<code id="previewCommand" style="display:block;overflow-wrap:anywhere;font-size:13px"></code>
<small>Chỉ dùng một ID liên tục chứa diễn biến ngã; nếu đổi ID giữa lúc ngã, xem lại hoặc loại clip đó.</small>
<label><input id="annotationReviewed" type="checkbox"> Đã xem hết clip và kiểm tra nhãn/thời điểm</label>
<label>Lý do loại video (để trống nếu dùng)<input id="excluded" type="text" placeholder="Ví dụ nhãn sai, hỏng, không thấy người"></label>
<label>Ghi chú<input id="note" type="text"></label>
<button onclick="save(false)">Lưu</button> <button onclick="save(true)">Lưu và tiếp</button>
<p id="message"></p></section></main>
<script>
const token='__TOKEN__';let rows=[],selected=[],position=0,current=null;
const $=id=>document.getElementById(id),video=$('video');
async function init(){let r=await fetch('/data');let data=await r.json();rows=data.videos;filter()}
function filter(){let label=$('category').value,q=$('query').value.toLowerCase();
 selected=rows.filter(r=>(label===''||String(r.label)===label)&&r.video_id.toLowerCase().includes(q)&&
 (!$('pending').checked||!r.group_reviewed||!r.annotation_reviewed));position=0;show()}
function show(){current=selected[position];$('message').textContent='';$('count').textContent=`${selected.length?position+1:0}/${selected.length}; tổng ${rows.length}`;
 if(!current){$('name').textContent='Không còn video trong bộ lọc';video.removeAttribute('src');return}
 $('name').textContent=current.video_id;video.src='/video?id='+encodeURIComponent(current.video_id);
 $('group').value=current.group_id||'';$('subject').value=current.subject_id||'';$('session').value=current.session_id||'';
 $('groupReviewed').checked=!!current.group_reviewed;$('annotationReviewed').checked=!!current.annotation_reviewed;
 $('track').value=current.track_id??'';$('events').value=JSON.stringify(current.events||[],null,2);
 $('excluded').value=current.excluded_reason||'';$('note').value=current.review_note||'';
 $('suggestion').textContent='Gợi ý từ tên file (chưa xác minh): '+current.group_suggestion;
 $('previewCommand').textContent='.\\venv\\Scripts\\python.exe -m vision.train.fall_lstm.extract preview --video-id "'+current.video_id+'" --output "vision/train/artifacts/demos/annotation_ids.mp4"';
 $('start').value='';}
function move(delta){if(selected.length){position=Math.max(0,Math.min(selected.length-1,position+delta));show()}}
function step(delta){video.pause();video.currentTime=Math.max(0,Math.min(video.duration||Infinity,video.currentTime+delta/15))}
function markStart(){$('start').value=video.currentTime.toFixed(3)}
function addEvent(){try{let a=JSON.parse($('events').value);let start=Number($('start').value),end=Number(video.currentTime.toFixed(3));
 if($('start').value===''||end<=start)throw Error('Cần mốc bắt đầu trước kết thúc');a.push({start,end});a.sort((x,y)=>x.start-y.start);$('events').value=JSON.stringify(a,null,2)}catch(e){$('message').textContent=e.message}}
video.ontimeupdate=()=>$('time').textContent=video.currentTime.toFixed(3);
video.onkeydown=e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();step(e.key==='ArrowLeft'?-1:1)}};
async function save(next){if(!current)return;try{const body={video_id:current.video_id,group_id:$('group').value.trim(),
 subject_id:$('subject').value.trim(),session_id:$('session').value.trim(),group_reviewed:$('groupReviewed').checked,
 annotation_reviewed:$('annotationReviewed').checked,events:JSON.parse($('events').value),
 track_id:$('track').value===''?null:Number($('track').value),excluded_reason:$('excluded').value.trim(),review_note:$('note').value,
 duration:Number.isFinite(video.duration)?video.duration:undefined};
 let response=await fetch('/save',{method:'POST',headers:{'Content-Type':'application/json','X-Review-Token':token},body:JSON.stringify(body)});
 let data=await response.json();if(!response.ok)throw Error(data.error);Object.assign(current,data.row);$('message').textContent='Đã lưu';if(next)move(1)
 }catch(e){$('message').textContent=e.message}}
init();
</script></html>'''


def create_server(manifest_path: Path, port: int = 8765) -> ThreadingHTTPServer:
    manifest = load_manifest(manifest_path)
    root = Path(manifest["dataset_root"]).resolve()
    rows = {r["video_id"]: r for r in manifest["videos"]}
    token = secrets.token_urlsafe(32)
    save_lock = threading.Lock()

    class Handler(BaseHTTPRequestHandler):
        def log_message(self, format, *args):
            pass

        def send_json(self, value, status=200):
            payload = json.dumps(value, ensure_ascii=False).encode()
            self.send_response(status)
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Content-Length", str(len(payload)))
            self.end_headers()
            self.wfile.write(payload)

        def do_GET(self):
            parsed = urlparse(self.path)
            if parsed.path == "/":
                payload = HTML.replace("__TOKEN__", token).encode()
                self.send_response(200)
                self.send_header("Content-Type", "text/html; charset=utf-8")
                self.send_header("Content-Length", str(len(payload)))
                self.end_headers()
                self.wfile.write(payload)
            elif parsed.path == "/data":
                self.send_json(manifest)
            elif parsed.path == "/video":
                video_id = parse_qs(parsed.query).get("id", [""])[0]
                if video_id not in rows:
                    self.send_error(404)
                    return
                path = (root / rows[video_id]["path"]).resolve()
                if not path.is_relative_to(root) or not path.is_file():
                    self.send_error(404)
                    return
                size = path.stat().st_size
                start, end = 0, size - 1
                byte_range = self.headers.get("Range", "")
                try:
                    if byte_range:
                        if not byte_range.startswith("bytes=") or "," in byte_range:
                            raise ValueError()
                        left, right = byte_range[6:].split("-", 1)
                        start = int(left or 0)
                        end = min(size - 1, int(right)) if right else size - 1
                        if not 0 <= start <= end < size:
                            raise ValueError()
                except ValueError:
                    self.send_error(416)
                    return
                self.send_response(206 if byte_range else 200)
                self.send_header("Content-Type", mimetypes.guess_type(path.name)[0] or "video/mp4")
                self.send_header("Accept-Ranges", "bytes")
                self.send_header("Content-Length", str(end - start + 1))
                if byte_range:
                    self.send_header("Content-Range", f"bytes {start}-{end}/{size}")
                self.end_headers()
                try:
                    with path.open("rb") as stream:
                        stream.seek(start)
                        remaining = end - start + 1
                        while remaining:
                            chunk = stream.read(min(1024 * 1024, remaining))
                            if not chunk:
                                break
                            self.wfile.write(chunk)
                            remaining -= len(chunk)
                except (ConnectionResetError, BrokenPipeError, ConnectionAbortedError):
                    pass
            else:
                self.send_error(404)

        def do_POST(self):
            if self.path != "/save" or self.headers.get("X-Review-Token") != token:
                self.send_error(403)
                return
            try:
                length = int(self.headers.get("Content-Length", 0))
                if not 0 < length < 100_000:
                    raise ValueError("Invalid request size")
                supplied = json.loads(self.rfile.read(length))
                video_id = supplied["video_id"]
                if video_id not in rows:
                    raise ValueError("Unknown video_id")
                row = copy.deepcopy(rows[video_id])
                for key in ("group_id", "subject_id", "session_id", "group_reviewed", "annotation_reviewed",
                            "events", "track_id", "excluded_reason", "review_note", "duration"):
                    if key in supplied:
                        row[key] = supplied[key]
                if any(not isinstance(row.get(key, ""), str) for key in
                       ("group_id", "subject_id", "session_id", "excluded_reason", "review_note")):
                    raise ValueError("Các trường tên nhóm/người/lần quay/ghi chú phải là văn bản")
                if any(not isinstance(row.get(key), bool) for key in ("group_reviewed", "annotation_reviewed")):
                    raise ValueError("Các cờ xác nhận phải là true hoặc false")
                if not isinstance(row["events"], list):
                    raise ValueError("events phải là danh sách JSON")
                if row.get("group_reviewed") and not row.get("group_id", "").strip():
                    raise ValueError("Cần group_id khi xác nhận đã kiểm tra nhóm")
                track = row.get("track_id")
                if track is not None and (not isinstance(track, int) or track < 0):
                    raise ValueError("track_id phải là số nguyên không âm")
                if row.get("annotation_reviewed") and not row.get("excluded_reason"):
                    check = dict(row, group_id=row.get("group_id") or "annotation-only", group_reviewed=True)
                    validate_annotations(check)
                with save_lock:
                    rows[video_id].update(row)
                    write_json(manifest_path, manifest)
                self.send_json({"row": row})
            except (ValueError, KeyError, TypeError) as error:
                self.send_json({"error": str(error)}, 400)

    return ThreadingHTTPServer(("127.0.0.1", port), Handler)


def serve(manifest_path: Path, port: int = 8765, open_browser: bool = False):
    server = create_server(manifest_path, port)
    url = f"http://127.0.0.1:{server.server_port}"
    print(f"Video reviewer: {url} (Ctrl+C để dừng)", flush=True)
    if open_browser:
        import webbrowser
        webbrowser.open(url)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        server.server_close()


def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--config")
    parser.add_argument("--port", type=int, default=8765)
    parser.add_argument("--open", action="store_true")
    args = parser.parse_args(argv)
    from .config import load_config, resolve_path
    serve(resolve_path(load_config(args.config), "manifest"), args.port, args.open)


if __name__ == "__main__":
    main()
