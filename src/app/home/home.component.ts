import { Component, ElementRef, ViewChild } from '@angular/core';
import { HttpClient } from '@angular/common/http';
@Component({
  selector: 'app-home',
  templateUrl: './home.component.html',
  styleUrls: ['./home.component.scss']
})
export class HomeComponent {

  @ViewChild('video') video!: ElementRef<HTMLVideoElement>;
  @ViewChild('canvas') canvas!: ElementRef<HTMLCanvasElement>;

  siteName = '';
  employeeName = '';
  remark = '';
  gps = '';
  preview: string | null = null;
  status = '';

  lastImageData = '';
  coords: any = null;
WEB_APP_EXEC_URL = 'https://nodejs-serverless-function-express-two-ebon-23.vercel.app/api/attendance';

  ngAfterViewInit() {
    this.startCamera();
  }

  // ----------------- CAMERA -----------------
  async startCamera() {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' }
      });
      this.video.nativeElement.srcObject = stream;
    } catch (e) {
      this.status = 'Camera error: ' + e;
    }
  }

  async takeSelfie() {
    const video = this.video.nativeElement;
    const canvas = this.canvas.nativeElement;
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;

    const ctx = canvas.getContext('2d');
    ctx?.drawImage(video, 0, 0);

    const raw = canvas.toDataURL('image/jpeg', 0.92);
    this.lastImageData = await this.compress(raw);
    this.preview = this.lastImageData;
  }

  retake() {
    this.preview = null;
    this.lastImageData = '';
  }

  // ----------------- COMPRESSION -----------------
  async compress(dataUrl: string, maxBytes = 1_200_000): Promise<string> {
    let img = new Image();
    img.src = dataUrl;
    await img.decode();

    const canvas = this.canvas.nativeElement;
    const ctx = canvas.getContext('2d');

    let quality = 0.9;
    let output = dataUrl;

    while (true) {
      canvas.width = img.width;
      canvas.height = img.height;

      ctx?.drawImage(img, 0, 0);

      output = canvas.toDataURL('image/jpeg', quality);
      const size = this.base64Size(output);

      if (size <= maxBytes || quality <= 0.35) break;
      quality -= 0.1;
    }
    return output;
  }

  base64Size(b64: string): number {
    const s = b64.split(',')[1];
    return Math.ceil(s.length * 3 / 4);
  }

  // ----------------- GPS -----------------
  getGPS() {
    navigator.geolocation.getCurrentPosition(
      pos => {
        this.coords = pos.coords;
        this.gps =
          pos.coords.latitude.toFixed(6) +
          ', ' +
          pos.coords.longitude.toFixed(6);
      },
      err => this.status = 'GPS error: ' + err.message,
      { enableHighAccuracy: true }
    );
  }

  // ----------------- SUBMIT -----------------
async submit(): Promise<void> {
  if (!this.siteName) { this.status = "Enter site name"; return; }
  if (!this.employeeName) { this.status = "Enter employee name"; return; }
  if (!this.lastImageData) { this.status = "Take selfie first"; return; }
  if (!this.coords) { this.status = "Get GPS first"; return; }

  const payload = {
    siteName: this.siteName,
    name: this.employeeName,
    remark: this.remark,
    lat: this.coords.latitude,
    lon: this.coords.longitude,
    imageData: this.lastImageData,
    deviceInfo: navigator.userAgent
  };

  try {
    const res = await fetch(this.WEB_APP_EXEC_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    const data = await res.json();

    if (data.status === 'ok') {
      this.status = 'Submitted ✓';
      this.reset();
      return;
    } else {
      this.status = 'Error: ' + data.message;
      return;
    }
  } catch (err) {
    this.status = 'Upload failed: ' + err;
    return;
  }
}





  reset() {
    this.preview = null;
    this.lastImageData = '';
    this.siteName = '';
    this.employeeName = '';
    this.remark = '';
    this.gps = '';
  }
}
