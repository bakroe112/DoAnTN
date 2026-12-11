"""Run the live camera demo from the backend directory."""
import sys

from vision.app.main import main


if __name__ == "__main__":
    main(["camera", *sys.argv[1:]], default_camera_source="rtsp://192.168.1.80:8554/screen")
