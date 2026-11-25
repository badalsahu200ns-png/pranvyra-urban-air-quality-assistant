"""
Asset Generation Script for PRANVYRA.
Generates 8 high-resolution, futuristic, gradient-rich WebP visual assets in frontend/public/assets/pranvyra/
using Pillow.
"""
import os
import math
from PIL import Image, ImageDraw, ImageFont, ImageFilter


def ensure_dir(path):
    os.makedirs(path, exist_ok=True)


def create_gradient(width, height, color1, color2, vertical=True):
    base = Image.new("RGBA", (width, height), color1)
    top = Image.new("RGBA", (width, height), color2)
    mask = Image.new("L", (width, height))
    mask_data = []
    for y in range(height):
        for x in range(width):
            ratio = y / height if vertical else x / width
            mask_data.append(int(ratio * 255))
    mask.putdata(mask_data)
    base.paste(top, (0, 0), mask)
    return base


def generate_all_assets():
    target_dir = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", "..", "frontend", "public", "assets", "pranvyra"))
    ensure_dir(target_dir)
    print(f"Target directory for assets: {target_dir}")

    # 1. hero_environment.webp (1200 x 600)
    w, h = 1200, 600
    img = create_gradient(w, h, (10, 25, 47, 255), (15, 76, 92, 255))
    draw = ImageDraw.Draw(img)
    # Sun / Atmosphere glow
    draw.ellipse([800, 50, 1100, 350], fill=(230, 175, 46, 60))
    draw.ellipse([850, 100, 1050, 300], fill=(255, 214, 112, 100))
    # Hills & Cityscape silhouette
    draw.polygon([(0, 420), (300, 320), (600, 400), (900, 310), (1200, 380), (1200, 600), (0, 600)], fill=(20, 45, 60, 220))
    draw.polygon([(0, 480), (250, 400), (550, 460), (850, 390), (1200, 450), (1200, 600), (0, 600)], fill=(12, 64, 75, 255))
    # Green canopy foreground
    draw.rectangle([0, 530, 1200, 600], fill=(16, 185, 129, 255))
    # Clean air aura particles
    for i in range(40):
        cx = (i * 31) % w
        cy = 100 + (i * 17) % 350
        r = (i % 6) + 3
        draw.ellipse([cx - r, cy - r, cx + r, cy + r], fill=(255, 255, 255, 120))
    # Text overlay placeholder
    draw.text((60, 80), "PRANVYRA", fill=(255, 255, 255, 240))
    draw.text((60, 120), "India's Personal & Community Clean-Air Intelligence", fill=(52, 211, 153, 230))
    img.convert("RGB").save(os.path.join(target_dir, "hero_environment.webp"), "WEBP", quality=90)
    print("Saved hero_environment.webp")

    # 2. sustainable_transport.webp (800 x 600)
    w, h = 800, 600
    img = create_gradient(w, h, (15, 23, 42, 255), (2, 44, 34, 255))
    draw = ImageDraw.Draw(img)
    # Transit tracks & electric bus glow
    draw.rectangle([0, 450, 800, 600], fill=(30, 41, 59, 255))
    draw.line([0, 480, 800, 480], fill=(52, 211, 153, 200), width=4)
    draw.line([0, 540, 800, 540], fill=(56, 189, 248, 200), width=4)
    # Metro / Electric Bus geometric icon
    draw.rounded_rectangle([150, 220, 650, 420], radius=30, fill=(16, 185, 129, 200), outline=(52, 211, 153, 255), width=6)
    # Windows
    for bx in range(200, 620, 100):
        draw.rounded_rectangle([bx, 260, bx + 70, 330], radius=10, fill=(15, 23, 42, 220))
    # Headlights
    draw.ellipse([170, 360, 210, 390], fill=(254, 240, 138, 255))
    draw.ellipse([590, 360, 630, 390], fill=(254, 240, 138, 255))
    draw.text((220, 120), "SUSTAINABLE MOBILITY", fill=(255, 255, 255, 240))
    draw.text((220, 150), "Metro • E-Bus • Carpool • Active Cycling", fill=(110, 231, 183, 220))
    img.convert("RGB").save(os.path.join(target_dir, "sustainable_transport.webp"), "WEBP", quality=90)
    print("Saved sustainable_transport.webp")

    # 3. composting.webp (800 x 600)
    w, h = 800, 600
    img = create_gradient(w, h, (20, 24, 15, 255), (42, 60, 28, 255))
    draw = ImageDraw.Draw(img)
    # Compost bin illustration
    draw.polygon([(260, 240), (540, 240), (500, 480), (300, 480)], fill=(78, 59, 45, 255), outline=(134, 239, 172, 220), width=5)
    # Slats
    draw.line([270, 300, 530, 300], fill=(134, 239, 172, 180), width=3)
    draw.line([280, 360, 520, 360], fill=(134, 239, 172, 180), width=3)
    draw.line([290, 420, 510, 420], fill=(134, 239, 172, 180), width=3)
    # Sprouting plant on top
    draw.ellipse([370, 180, 430, 240], fill=(34, 197, 94, 255))
    draw.line([400, 240, 400, 200], fill=(22, 101, 52, 255), width=4)
    # Methane zero badge
    draw.rounded_rectangle([250, 500, 550, 550], radius=15, fill=(22, 101, 52, 255), outline=(134, 239, 172, 255), width=2)
    draw.text((280, 515), "100% LANDFILL METHANE DIVERTED", fill=(255, 255, 255, 240))
    img.convert("RGB").save(os.path.join(target_dir, "composting.webp"), "WEBP", quality=90)
    print("Saved composting.webp")

    # 4. energy_conservation.webp (800 x 600)
    w, h = 800, 600
    img = create_gradient(w, h, (10, 15, 30, 255), (20, 40, 70, 255))
    draw = ImageDraw.Draw(img)
    # Light bulb outline / Solar panel
    draw.ellipse([320, 180, 480, 340], fill=(254, 240, 138, 50), outline=(250, 204, 21, 255), width=5)
    draw.polygon([(360, 340), (440, 340), (420, 400), (380, 400)], fill=(148, 163, 184, 255))
    # AC 26°C Badge
    draw.rounded_rectangle([220, 430, 580, 510], radius=20, fill=(30, 58, 138, 220), outline=(56, 189, 248, 255), width=4)
    draw.text((260, 450), "AC AT 26°C • BEE 5-STAR SAVINGS", fill=(255, 255, 255, 255))
    draw.text((250, 475), "CEA Indian Grid Factor: 0.71 kg CO2e/kWh", fill=(147, 197, 253, 230))
    img.convert("RGB").save(os.path.join(target_dir, "energy_conservation.webp"), "WEBP", quality=90)
    print("Saved energy_conservation.webp")

    # 5. water_conservation.webp (800 x 600)
    w, h = 800, 600
    img = create_gradient(w, h, (8, 28, 48, 255), (14, 116, 144, 255))
    draw = ImageDraw.Draw(img)
    # Water drop
    draw.polygon([(400, 160), (310, 320), (490, 320)], fill=(56, 189, 248, 220))
    draw.ellipse([310, 240, 490, 420], fill=(56, 189, 248, 220), outline=(224, 242, 254, 255), width=4)
    # Ripple circles
    for r in range(120, 260, 40):
        draw.ellipse([400 - r, 460 - r // 3, 400 + r, 460 + r // 3], outline=(125, 211, 252, 160), width=3)
    draw.text((220, 510), "RAINWATER HARVESTING & ZERO LEAKS", fill=(255, 255, 255, 240))
    img.convert("RGB").save(os.path.join(target_dir, "water_conservation.webp"), "WEBP", quality=90)
    print("Saved water_conservation.webp")

    # 6. pranvyra_voice_core.webp (800 x 800)
    w, h = 800, 800
    img = create_gradient(w, h, (4, 7, 17, 255), (15, 23, 42, 255))
    draw = ImageDraw.Draw(img)
    cx, cy = 400, 400
    # Layered orbital glowing rings
    draw.ellipse([cx - 280, cy - 280, cx + 280, cy + 280], outline=(14, 165, 233, 60), width=2)
    draw.ellipse([cx - 240, cy - 240, cx + 240, cy + 240], outline=(99, 102, 241, 100), width=3)
    draw.ellipse([cx - 180, cy - 180, cx + 180, cy + 180], outline=(56, 189, 248, 160), width=4)
    draw.ellipse([cx - 130, cy - 130, cx + 130, cy + 130], outline=(168, 85, 247, 200), width=5)
    # Glowing central core
    draw.ellipse([cx - 90, cy - 90, cx + 90, cy + 90], fill=(14, 165, 233, 180))
    draw.ellipse([cx - 60, cy - 60, cx + 60, cy + 60], fill=(224, 242, 254, 240))
    # Sound-reactive radial spokes
    for deg in range(0, 360, 15):
        rad = math.radians(deg)
        length = 190 + (30 if (deg % 30 == 0) else 0)
        x1 = cx + math.cos(rad) * 140
        y1 = cy + math.sin(rad) * 140
        x2 = cx + math.cos(rad) * length
        y2 = cy + math.sin(rad) * length
        draw.line([x1, y1, x2, y2], fill=(56, 189, 248, 180), width=2)
    img.convert("RGB").save(os.path.join(target_dir, "pranvyra_voice_core.webp"), "WEBP", quality=90)
    print("Saved pranvyra_voice_core.webp")

    # 7. community_green_action.webp (800 x 600)
    w, h = 800, 600
    img = create_gradient(w, h, (17, 24, 39, 255), (6, 78, 59, 255))
    draw = ImageDraw.Draw(img)
    # Interlinked community nodes
    nodes = [(250, 300), (400, 200), (550, 300), (470, 420), (330, 420)]
    for i in range(len(nodes)):
        for j in range(i + 1, len(nodes)):
            draw.line([nodes[i], nodes[j]], fill=(52, 211, 153, 140), width=3)
    for x, y in nodes:
        draw.ellipse([x - 25, y - 25, x + 25, y + 25], fill=(16, 185, 129, 220), outline=(209, 250, 229, 255), width=3)
    draw.text((220, 120), "COMMUNITY AIR ACTION", fill=(255, 255, 255, 240))
    draw.text((220, 520), "Citizen Alerts • RWA Action • Zero Waste Burning", fill=(167, 243, 208, 230))
    img.convert("RGB").save(os.path.join(target_dir, "community_green_action.webp"), "WEBP", quality=90)
    print("Saved community_green_action.webp")

    # 8. environmental_data_visual.webp (800 x 600)
    w, h = 800, 600
    img = create_gradient(w, h, (10, 15, 28, 255), (15, 30, 55, 255))
    draw = ImageDraw.Draw(img)
    # Grid lines
    for x in range(100, 750, 80):
        draw.line([x, 150, x, 450], fill=(30, 41, 59, 120), width=1)
    for y in range(150, 500, 60):
        draw.line([100, y, 700, y], fill=(30, 41, 59, 120), width=1)
    # Telemetry curve
    points = [(100, 380), (180, 340), (260, 400), (340, 280), (420, 220), (500, 260), (580, 190), (660, 230), (700, 180)]
    for i in range(len(points) - 1):
        draw.line([points[i], points[i + 1]], fill=(56, 189, 248, 255), width=5)
        draw.ellipse([points[i][0] - 5, points[i][1] - 5, points[i][0] + 5, points[i][1] + 5], fill=(224, 242, 254, 255))
    draw.text((120, 100), "REAL-TIME CPCB TELEMETRY & DISPERSION", fill=(255, 255, 255, 240))
    draw.text((120, 480), "PM2.5 • PM10 • NO2 • Temperature • Boundary Layer Inversion", fill=(147, 197, 253, 220))
    img.convert("RGB").save(os.path.join(target_dir, "environmental_data_visual.webp"), "WEBP", quality=90)
    print("Saved environmental_data_visual.webp")


if __name__ == "__main__":
    generate_all_assets()
