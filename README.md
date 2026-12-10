# QR Studio — Generador de Códigos QR Web

Proyecto estático

## Estructura de archivos
- `index.html`: Estructura semántica, pestañas de contenido, acordeones de personalización y 3 espacios reservados para Google AdSense (`728×90`, `300×250`, `970×90`).
- `styles.css`: Estilos personalizados, patrón de damero para fondos transparentes y reglas de diseño responsivo.
- `app.js`: Motor reactivo con `qr-code-styling`, debounce de 150 ms, validación de contraste WCAG, corrección de errores dinámica (M a H al subir logotipo), Quiet Zone ≥ 4 módulos y exportación PNG/SVG/Portapapeles.