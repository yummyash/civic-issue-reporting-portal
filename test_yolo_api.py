import requests
import base64

# Convert image to base64
with open(r"C:\Users\YASH PATIL\Downloads\download (2).jpeg", "rb") as f:
    image_base64 = base64.b64encode(f.read()).decode('utf-8')

# Define the API endpoint
url = "http://localhost:5000/detect"

# Prepare JSON payload
payload = {"image": image_base64}

# Send the request with correct headers
headers = {"Content-Type": "application/json"}
response = requests.post(url, json=payload, headers=headers)

# Print response from the server
print(response.json())
