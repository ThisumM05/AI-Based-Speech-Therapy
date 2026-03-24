import sys
import json
import os

try:
    import cv2
    import numpy as np
    OPENCV_AVAILABLE = True
except ImportError:
    OPENCV_AVAILABLE = False


def compare_faces(image_path1, image_path2):
    if not OPENCV_AVAILABLE:
        return {
            "error": "OpenCV is not installed. Please install it using: py -m pip install opencv-contrib-python",
            "match": False,
            "score": 0,
            "installation_required": True
        }

    try:
        # Load images
        img1 = cv2.imread(image_path1)
        img2 = cv2.imread(image_path2)

        if img1 is None or img2 is None:
            return {"error": "Failed to load one or both images"}

        # Convert to grayscale
        gray1 = cv2.cvtColor(img1, cv2.COLOR_BGR2GRAY)
        gray2 = cv2.cvtColor(img2, cv2.COLOR_BGR2GRAY)

        # Load Haar cascade for face detection
        cascade_path = cv2.data.haarcascades + 'haarcascade_frontalface_default.xml'
        face_cascade = cv2.CascadeClassifier(cascade_path)

        if face_cascade.empty():
            return {"error": "Failed to load Haar cascade"}

        # Detect faces
        faces1 = face_cascade.detectMultiScale(gray1, 1.1, 4)
        faces2 = face_cascade.detectMultiScale(gray2, 1.1, 4)

        if len(faces1) == 0 or len(faces2) == 0:
            return {"match": False, "score": 0, "reason": "No face detected in one or both images"}

        # Get the largest face from each image
        (x1, y1, w1, h1) = max(faces1, key=lambda f: f[2] * f[3])
        (x2, y2, w2, h2) = max(faces2, key=lambda f: f[2] * f[3])

        # Crop faces
        face1 = gray1[y1:y1+h1, x1:x1+w1]
        face2 = gray2[y2:y2+h2, x2:x2+w2]

        # Resize to standard size for comparison (e.g., 100x100)
        face1 = cv2.resize(face1, (100, 100))
        face2 = cv2.resize(face2, (100, 100))

        # Method 1: Structural Similarity (MSE based)
        # using simple Mean Squared Error for now as a proxy
        err = np.sum((face1.astype("float") - face2.astype("float")) ** 2)
        err /= float(face1.shape[0] * face1.shape[1])

        # Convert MSE to a 0-100 score (approximate)
        # Lower MSE is better. 0 is perfect match.
        # Let's say MSE > 5000 is a mismatch.
        # Score = max(0, 100 - (err / 50))

        # Method 2: Histogram Comparison
        hist1 = cv2.calcHist([face1], [0], None, [256], [0, 256])
        hist2 = cv2.calcHist([face2], [0], None, [256], [0, 256])

        cv2.normalize(hist1, hist1, 0, 1, cv2.NORM_MINMAX)
        cv2.normalize(hist2, hist2, 0, 1, cv2.NORM_MINMAX)

        # correlation: 1.0 is perfect match
        hist_score = cv2.compareHist(hist1, hist2, cv2.HISTCMP_CORREL)

        # Combine metrics?
        # For simplicity in this demo, let's trust Histogram Correlation more for identity
        # if lighting is consistent, but MSE is better for "exact same image".

        # Let's map correlation to percentage
        # -1 to 1 -> 0 to 100
        similarity_percent = max(0, (hist_score * 100))

        # Threshold - Set to 1% for very lenient testing
        THRESHOLD = 1.0
        is_match = similarity_percent >= THRESHOLD

        return {
            "match": is_match,
            "score": round(similarity_percent, 2),
            "mse": round(err, 2),
            "threshold": THRESHOLD
        }

    except Exception as e:
        return {"error": str(e)}


if __name__ == "__main__":
    if len(sys.argv) < 3:
        print(json.dumps({"error": "Missing arguments"}))
        sys.exit(1)

    img1_path = sys.argv[1]
    img2_path = sys.argv[2]

    result = compare_faces(img1_path, img2_path)
    print(json.dumps(result))
