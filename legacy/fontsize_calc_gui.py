import tkinter as tk
from tkinter import ttk, messagebox
from fontsize_calc import calc_type_sizes, print_report  # dein bestehendes Script

def berechne():
    try:
        abstand = float(entry_abstand.get())
        visus = float(entry_visus.get())
        ratio = float(entry_ratio.get())
        ppi = float(entry_ppi.get())
        beleuchtung = combo_licht.get().lower()
        textarten = [t for t, var in checkbox_vars.items() if var.get()]
        if not textarten:
            textarten = None

        settings, results = calc_type_sizes(abstand, visus, ratio, ppi, textarten, beleuchtung)
        ausgabe.delete("1.0", tk.END)
        ausgabe.insert(tk.END, "–– Schriftgrößenrechner ––\n\n")
        ausgabe.insert(tk.END, "Eingaben:\n")
        for k, v in settings.items():
            ausgabe.insert(tk.END, f"{k:>25}: {v}\n")
        ausgabe.insert(tk.END, "\nErgebnisse pro Textart:\n")
        for r in results:
            ausgabe.insert(tk.END, "-" * 35 + "\n")
            for k, v in r.items():
                ausgabe.insert(tk.END, f"{k:>20}: {v}\n")
            ausgabe.insert(tk.END, "\n")
    except Exception as e:
        messagebox.showerror("Fehler", str(e))

root = tk.Tk()
root.title("Schriftgrößenrechner")

# Eingaben
frame_eingabe = ttk.LabelFrame(root, text="Eingabewerte")
frame_eingabe.grid(row=0, column=0, sticky="nsew", padx=10, pady=5)

ttk.Label(frame_eingabe, text="Sehabstand (cm):").grid(row=0, column=0, sticky="e")
entry_abstand = ttk.Entry(frame_eingabe)
entry_abstand.insert(0, "70")
entry_abstand.grid(row=0, column=1)

ttk.Label(frame_eingabe, text="Visus:").grid(row=1, column=0, sticky="e")
entry_visus = ttk.Entry(frame_eingabe)
entry_visus.insert(0, "0.8")
entry_visus.grid(row=1, column=1)

ttk.Label(frame_eingabe, text="x-Höhenverhältnis:").grid(row=2, column=0, sticky="e")
entry_ratio = ttk.Entry(frame_eingabe)
entry_ratio.insert(0, "0.47")
entry_ratio.grid(row=2, column=1)

ttk.Label(frame_eingabe, text="Bildschirmauflösung (ppi):").grid(row=3, column=0, sticky="e")
entry_ppi = ttk.Entry(frame_eingabe)
entry_ppi.insert(0, "96")
entry_ppi.grid(row=3, column=1)

ttk.Label(frame_eingabe, text="Beleuchtung:").grid(row=4, column=0, sticky="e")
combo_licht = ttk.Combobox(frame_eingabe, values=["good", "medium", "poor"])
combo_licht.set("good")
combo_licht.grid(row=4, column=1)

# Textarten
frame_textarten = ttk.LabelFrame(root, text="Textarten")
frame_textarten.grid(row=1, column=0, sticky="nsew", padx=10, pady=5)

checkbox_vars = {}
for i, textart in enumerate(["Schautext", "Konsultationstext", "Lesetext"]):
    var = tk.BooleanVar(value=True)
    cb = ttk.Checkbutton(frame_textarten, text=textart, variable=var)
    cb.grid(row=i, column=0, sticky="w")
    checkbox_vars[textart] = var

# Button
ttk.Button(root, text="Berechnen", command=berechne).grid(row=2, column=0, pady=10)

# Ausgabe
ausgabe = tk.Text(root, height=20, width=70)
ausgabe.grid(row=3, column=0, padx=10, pady=5)

root.mainloop()
