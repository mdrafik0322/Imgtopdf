// Initialize jsPDF
const { jsPDF } = window.jspdf;

// DOM Elements
const dropArea = document.getElementById('dropArea');
const fileInput = document.getElementById('fileInput');
const browseBtn = document.getElementById('browseBtn');
const previewContainer = document.getElementById('previewContainer');
const previewSection = document.getElementById('previewSection');
const resetBtn = document.getElementById('resetBtn');
const convertBtn = document.getElementById('convertBtn');
const notification = document.getElementById('notification');
const pageLayout = document.getElementById('pageLayout');
const borderWidth = document.getElementById('borderWidth');
const borderWidthValue = document.getElementById('borderWidthValue');
const borderColor = document.getElementById('borderColor');
const pageFormat = document.getElementById('pageFormat');

// State
let uploadedImages = [];

// Event Listeners
browseBtn.addEventListener('click', () => fileInput.click());
fileInput.addEventListener('change', handleFileSelect);
dropArea.addEventListener('dragover', handleDragOver);
dropArea.addEventListener('dragleave', handleDragLeave);
dropArea.addEventListener('drop', handleDrop);
resetBtn.addEventListener('click', resetConverter);
convertBtn.addEventListener('click', convertToPDF);
borderWidth.addEventListener('input', updateBorderWidthValue);

// Initialize border width display
updateBorderWidthValue();

// Functions
function handleDragOver(e) {
    e.preventDefault();
    dropArea.classList.add('dragover');
}

function handleDragLeave(e) {
    e.preventDefault();
    dropArea.classList.remove('dragover');
}

function handleDrop(e) {
    e.preventDefault();
    dropArea.classList.remove('dragover');
    
    const files = e.dataTransfer.files;
    if (files.length) {
        processFiles(files);
    }
}

function handleFileSelect(e) {
    const files = e.target.files;
    if (files.length) {
        processFiles(files);
    }
}

function processFiles(files) {
    const imageFiles = Array.from(files).filter(file => file.type.startsWith('image/'));
    
    if (imageFiles.length === 0) {
        showNotification('Please select image files only.', 'error');
        return;
    }
    
    uploadedImages = [];
    previewContainer.innerHTML = '';
    
    imageFiles.forEach((file, index) => {
        const reader = new FileReader();
        
        reader.onload = function(e) {
            uploadedImages.push({
                name: file.name,
                src: e.target.result,
                file: file
            });
            
            createPreview(e.target.result, file.name);
            
            // Show preview section when first image is loaded
            if (uploadedImages.length === 1) {
                previewSection.style.display = 'block';
            }
        };
        
        reader.readAsDataURL(file);
    });
    
    showNotification(`Loaded ${imageFiles.length} image(s)`, 'success');
}

function createPreview(src, name) {
    const previewItem = document.createElement('div');
    previewItem.className = 'preview-item';
    previewItem.innerHTML = `
        <img src="${src}" alt="${name}">
    `;
    previewContainer.appendChild(previewItem);
}

function updateBorderWidthValue() {
    borderWidthValue.textContent = borderWidth.value;
}

function resetConverter() {
    uploadedImages = [];
    previewContainer.innerHTML = '';
    previewSection.style.display = 'none';
    fileInput.value = '';
    showNotification('Converter reset', 'success');
}

function convertToPDF() {
    if (uploadedImages.length === 0) {
        showNotification('Please upload at least one image', 'error');
        return;
    }
    
    showNotification('Converting to PDF...', 'success');
    
    // Get settings
    const layout = pageLayout.value;
    const border = parseInt(borderWidth.value);
    const borderClr = borderColor.value;
    const format = pageFormat.value;
    
    // Create PDF based on layout
    if (layout === 'single') {
        createSinglePagePDF(format, border, borderClr);
    } else if (layout === 'spread') {
        createSpreadPagePDF(format, border, borderClr);
    } else if (layout === 'grid') {
        createGridPagePDF(format, border, borderClr);
    }
}

function createSinglePagePDF(format, border, borderColor) {
    // Page dimensions in mm
    const pageDimensions = getPageDimensions(format);
    const pdf = new jsPDF({
        orientation: pageDimensions.width > pageDimensions.height ? 'landscape' : 'portrait',
        unit: 'mm',
        format: format
    });
    
    const pageWidth = pdf.internal.pageSize.getWidth();
    const pageHeight = pdf.internal.pageSize.getHeight();
    
    let firstPage = true;
    
    uploadedImages.forEach((image, index) => {
        if (!firstPage) {
            pdf.addPage();
        }
        firstPage = false;
        
        // Calculate image dimensions with border
        const imgRatio = image.width / image.height;
        const availableWidth = pageWidth - (2 * border);
        const availableHeight = pageHeight - (2 * border);
        
        let imgWidth, imgHeight;
        
        if (imgRatio > availableWidth / availableHeight) {
            // Image is wider
            imgWidth = availableWidth;
            imgHeight = availableWidth / imgRatio;
        } else {
            // Image is taller
            imgHeight = availableHeight;
            imgWidth = availableHeight * imgRatio;
        }
        
        const x = (pageWidth - imgWidth) / 2;
        const y = (pageHeight - imgHeight) / 2;
        
        // Add border
        if (border > 0) {
            pdf.setDrawColor(borderColor);
            pdf.setLineWidth(border);
            pdf.rect(x - border/2, y - border/2, imgWidth + border, imgHeight + border);
        }
        
        // Add image
        pdf.addImage(image.src, 'JPEG', x, y, imgWidth, imgHeight);
    });
    
    // Save PDF
    pdf.save('converted-images.pdf');
    showNotification('PDF created successfully!', 'success');
}

function createSpreadPagePDF(format, border, borderColor) {
    // Page dimensions in mm
    const pageDimensions = getPageDimensions(format);
    const pdf = new jsPDF({
        orientation: pageDimensions.width > pageDimensions.height ? 'landscape' : 'portrait',
        unit: 'mm',
        format: format
    });
    
    const pageWidth = pdf.internal.pageSize.getWidth();
    const pageHeight = pdf.internal.pageSize.getHeight();
    const halfWidth = (pageWidth - (3 * border)) / 2;
    const availableHeight = pageHeight - (2 * border);
    
    for (let i = 0; i < uploadedImages.length; i += 2) {
        if (i > 0) {
            pdf.addPage();
        }
        
        // First image (left side)
        const image1 = uploadedImages[i];
        if (image1) {
            const imgRatio1 = image1.width / image1.height;
            let imgWidth1, imgHeight1;
            
            if (imgRatio1 > halfWidth / availableHeight) {
                imgWidth1 = halfWidth;
                imgHeight1 = halfWidth / imgRatio1;
            } else {
                imgHeight1 = availableHeight;
                imgWidth1 = availableHeight * imgRatio1;
            }
            
            const x1 = border;
            const y1 = (pageHeight - imgHeight1) / 2;
            
            // Add border for first image
            if (border > 0) {
                pdf.setDrawColor(borderColor);
                pdf.setLineWidth(border);
                pdf.rect(x1 - border/2, y1 - border/2, imgWidth1 + border, imgHeight1 + border);
            }
            
            // Add first image
            pdf.addImage(image1.src, 'JPEG', x1, y1, imgWidth1, imgHeight1);
        }
        
        // Second image (right side)
        const image2 = uploadedImages[i + 1];
        if (image2) {
            const imgRatio2 = image2.width / image2.height;
            let imgWidth2, imgHeight2;
            
            if (imgRatio2 > halfWidth / availableHeight) {
                imgWidth2 = halfWidth;
                imgHeight2 = halfWidth / imgRatio2;
            } else {
                imgHeight2 = availableHeight;
                imgWidth2 = availableHeight * imgRatio2;
            }
            
            const x2 = pageWidth - halfWidth - border;
            const y2 = (pageHeight - imgHeight2) / 2;
            
            // Add border for second image
            if (border > 0) {
                pdf.setDrawColor(borderColor);
                pdf.setLineWidth(border);
                pdf.rect(x2 - border/2, y2 - border/2, imgWidth2 + border, imgHeight2 + border);
            }
            
            // Add second image
            pdf.addImage(image2.src, 'JPEG', x2, y2, imgWidth2, imgHeight2);
        }
    }
    
    // Save PDF
    pdf.save('converted-images-spread.pdf');
    showNotification('PDF with spread layout created successfully!', 'success');
}

function createGridPagePDF(format, border, borderColor) {
    // Page dimensions in mm
    const pageDimensions = getPageDimensions(format);
    const pdf = new jsPDF({
        orientation: pageDimensions.width > pageDimensions.height ? 'landscape' : 'portrait',
        unit: 'mm',
        format: format
    });
    
    const pageWidth = pdf.internal.pageSize.getWidth();
    const pageHeight = pdf.internal.pageSize.getHeight();
    
    // Calculate grid dimensions (2x2 grid)
    const cols = 2;
    const rows = 2;
    const cellWidth = (pageWidth - (border * (cols + 1))) / cols;
    const cellHeight = (pageHeight - (border * (rows + 1))) / rows;
    
    for (let i = 0; i < uploadedImages.length; i += 4) {
        if (i > 0) {
            pdf.addPage();
        }
        
        // Add up to 4 images per page
        for (let j = 0; j < 4; j++) {
            const imageIndex = i + j;
            if (imageIndex >= uploadedImages.length) break;
            
            const image = uploadedImages[imageIndex];
            const row = Math.floor(j / cols);
            const col = j % cols;
            
            const x = border + col * (cellWidth + border);
            const y = border + row * (cellHeight + border);
            
            // Calculate image dimensions to fit cell
            const imgRatio = image.width / image.height;
            const cellRatio = cellWidth / cellHeight;
            
            let imgWidth, imgHeight;
            
            if (imgRatio > cellRatio) {
                // Image is wider relative to cell
                imgWidth = cellWidth;
                imgHeight = cellWidth / imgRatio;
            } else {
                // Image is taller relative to cell
                imgHeight = cellHeight;
                imgWidth = cellHeight * imgRatio;
            }
            
            // Center image in cell
            const imgX = x + (cellWidth - imgWidth) / 2;
            const imgY = y + (cellHeight - imgHeight) / 2;
            
            // Add border
            if (border > 0) {
                pdf.setDrawColor(borderColor);
                pdf.setLineWidth(border);
                pdf.rect(x, y, cellWidth, cellHeight);
            }
            
            // Add image
            pdf.addImage(image.src, 'JPEG', imgX, imgY, imgWidth, imgHeight);
        }
    }
    
    // Save PDF
    pdf.save('converted-images-grid.pdf');
    showNotification('PDF with grid layout created successfully!', 'success');
}

function getPageDimensions(format) {
    // Dimensions in mm
    const dimensions = {
        'a4': { width: 210, height: 297 },
        'letter': { width: 216, height: 279 },
        'legal': { width: 216, height: 356 }
    };
    
    return dimensions[format] || dimensions['a4'];
}

function showNotification(message, type) {
    notification.textContent = message;
    notification.className = `notification ${type} show`;
    
    setTimeout(() => {
        notification.classList.remove('show');
    }, 3000);
}

// Preload images to get dimensions
function preloadImages() {
    uploadedImages.forEach(image => {
        const img = new Image();
        img.onload = function() {
            image.width = this.naturalWidth;
            image.height = this.naturalHeight;
        };
        img.src = image.src;
    });
}

// Update image dimensions when new images are added
const originalCreatePreview = createPreview;
createPreview = function(src, name) {
    originalCreatePreview(src, name);
    
    // Update dimensions for the newly added image
    const img = new Image();
    img.onload = function() {
        const lastImage = uploadedImages[uploadedImages.length - 1];
        if (lastImage) {
            lastImage.width = this.naturalWidth;
            lastImage.height = this.naturalHeight;
        }
    };
    img.src = src;
};