import torch
from PIL import Image
import io

def load_model():
    """
    Load the YOLOv5 model.
    Returns:
        model: The loaded YOLOv5 model.
    """
    try:
        # Load the YOLOv5 model
        model = torch.hub.load('ultralytics/yolov5', 'yolov5s')
        return model
    except Exception as e:
        print(f"Error loading YOLOv5 model: {e}")
        return None

# Load the model globally
model = load_model()

def detect_stray_animals(image_bytes):
    """
    Detect stray animals in the provided image.
    Args:
        image_bytes (bytes): The image data in bytes format.
    Returns:
        list: A list of dictionaries containing detected animal information.
              Example: [{'name': 'dog', 'confidence': 0.85, 'xmin': 100, 'ymin': 200, 'xmax': 300, 'ymax': 400}]
              If an error occurs, returns a dictionary with an 'error' key.
    """
    if model is None:
        return {'error': 'Model not loaded'}

    try:
        # Convert image bytes to PIL Image
        img = Image.open(io.BytesIO(image_bytes))

        # Convert to RGB if needed (YOLOv5 expects RGB images)
        if img.mode != 'RGB':
            img = img.convert('RGB')

        # Perform inference with YOLOv5
        results = model(img, size=640)  # Standard size for better detection

        # Process results into a pandas DataFrame
        df = results.pandas().xyxy[0]

        # Define the list of animal classes to detect
        animals = ['dog', 'cat', 'cow', 'bull', 'bee']  # Add more classes as needed

        # Filter results for animals with confidence > 0.5
        detected = df[(df['name'].isin(animals)) & (df['confidence'] > 0.5)]

        # Convert the filtered results to a list of dictionaries
        return detected.to_dict('records')

    except Exception as e:
        print(f"Inference error: {str(e)}")
        return {'error': str(e)}