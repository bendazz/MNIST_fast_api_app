import base64
import random
from io import BytesIO
from fastapi.staticfiles import StaticFiles
from fastapi import FastAPI
import torch
import torch.nn as nn
from torchvision import datasets, transforms

app = FastAPI()

test_dataset = datasets.MNIST(root="./data", train=False, download=True)

model = nn.Sequential(
    nn.Flatten(),
    nn.Linear(784,128),
    nn.ReLU(),
    nn.Linear(128,64),
    nn.ReLU(),
    nn.Linear(64,10)
)
model.load_state_dict(torch.load("mnist_model.pth", map_location="cpu"))
model.eval()

@app.get("/random-image")
def random_image():
    index = random.randint(0, len(test_dataset) - 1)
    image, label = test_dataset[index]
    buffer = BytesIO()
    image.save(buffer, format="PNG")
    img_base64 = base64.b64encode(buffer.getvalue()).decode("utf-8")
    return {"index": index, "label": int(label), "image": img_base64}

transform = transforms.Compose([
    transforms.ToTensor(),
    transforms.Normalize((0.1307,), (0.3081,))
])

@app.get("/predict")
def predict(index: int):
    image, label = test_dataset[index]
    img_tensor = transform(image).unsqueeze(0)
    with torch.no_grad():
        output = model(img_tensor)
    prediction = output.argmax(dim=1).item()
    return {"index": index, "label": int(label), "prediction": prediction}

app.mount("/", StaticFiles(directory="static", html=True), name="static")