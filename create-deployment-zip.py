import os
import shutil
import zipfile
from pathlib import Path

# Create deployment package
def create_deployment_zip():
    zip_name = 'romz-hostinger-deployment.zip'
    
    # Remove old zip if exists
    if os.path.exists(zip_name):
        os.remove(zip_name)
    
    # Create ZIP file
    with zipfile.ZipFile(zip_name, 'w', zipfile.ZIP_DEFLATED) as zipf:
        # Add dist files at root level (extract directly into public_html/)
        dist_dir = Path('dist')
        if dist_dir.exists():
            for file in dist_dir.rglob('*'):
                if file.is_file():
                    arcname = str(file.relative_to(dist_dir))
                    zipf.write(file, arcname)
                    print(f"Added: {arcname}")
        
        # Add .htaccess
        if os.path.exists('.htaccess'):
            zipf.write('.htaccess', '.htaccess')
            print("Added: .htaccess")
        
        # Add deployment README
        if os.path.exists('DEPLOYMENT_README.md'):
            zipf.write('DEPLOYMENT_README.md', 'DEPLOYMENT_README.md')
            print("Added: DEPLOYMENT_README.md")
    
    print(f"\n✓ Deployment package created: {zip_name}")
    print(f"  Size: {os.path.getsize(zip_name) / (1024*1024):.2f} MB")

if __name__ == '__main__':
    create_deployment_zip()
