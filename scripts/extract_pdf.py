from pdfminer.high_level import extract_text
src = r"C:\Projects\mantis-tt-platform\docs\projet_dev__1_ (1).pdf"
txt = extract_text(src)
with open(r"C:\Projects\mantis-tt-platform\docs\projet_dev_text.txt","w",encoding="utf-8") as f:
    f.write(txt)
print("extraction complete")
