from PIL import Image, ImageDraw, ImageFont
import os

def create_admin_icon():
    size = (512, 512)
    img = Image.new("RGBA", size, (0, 0, 0, 0))
    draw = ImageDraw.Draw(img)

    # Draw rounded dark background
    bg_box = [(20, 20), (492, 492)]
    # Outer glow / gold border
    draw.rounded_rectangle(bg_box, radius=90, fill=(28, 22, 16, 255), outline=(194, 120, 3, 255), width=16)
    
    # Inner border
    inner_box = [(40, 40), (472, 472)]
    draw.rounded_rectangle(inner_box, radius=75, fill=None, outline=(245, 158, 11, 80), width=4)

    # Draw Shield / Crest
    shield_pts = [
        (256, 110),
        (380, 150),
        (380, 310),
        (256, 410),
        (132, 310),
        (132, 150)
    ]
    draw.polygon(shield_pts, fill=(45, 30, 18, 255), outline=(245, 158, 11, 255))
    
    # Draw Inner Accent Lines
    draw.line([(256, 125), (256, 395)], fill=(194, 120, 3, 180), width=4)
    draw.line([(150, 230), (362, 230)], fill=(194, 120, 3, 180), width=4)

    # Draw Center Star / Diamond
    diamond_pts = [
        (256, 190),
        (296, 230),
        (256, 270),
        (216, 230)
    ]
    draw.polygon(diamond_pts, fill=(251, 191, 36, 255), outline=(255, 255, 255, 220))

    # Try to load a font or draw letters
    try:
        font = ImageFont.truetype("arial.ttf", 46)
        font_sub = ImageFont.truetype("arialbd.ttf", 36)
    except:
        font = ImageFont.load_default()
        font_sub = font

    # Draw Text "ADMIN"
    draw.text((256, 335), "ADMIN", fill=(255, 237, 213, 255), font=font_sub, anchor="mm")
    draw.text((256, 445), "TOEIC MR. NAM", fill=(245, 158, 11, 255), font=font_sub, anchor="mm")

    assets_dir = os.path.dirname(os.path.abspath(__file__))
    png_path = os.path.join(assets_dir, "icon.png")
    ico_path = os.path.join(assets_dir, "icon.ico")

    img.save(png_path, "PNG")
    
    # Save multi-size ICO
    img_sizes = [
        img.resize((16, 16), Image.Resampling.LANCZOS),
        img.resize((32, 32), Image.Resampling.LANCZOS),
        img.resize((48, 48), Image.Resampling.LANCZOS),
        img.resize((64, 64), Image.Resampling.LANCZOS),
        img.resize((128, 128), Image.Resampling.LANCZOS),
        img.resize((256, 256), Image.Resampling.LANCZOS)
    ]
    img_sizes[-1].save(ico_path, format="ICO", sizes=[(s.width, s.height) for s in img_sizes])
    print("Generated icons successfully:", png_path, ico_path)

if __name__ == "__main__":
    create_admin_icon()
