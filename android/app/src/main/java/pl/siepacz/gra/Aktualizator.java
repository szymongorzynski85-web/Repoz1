package pl.siepacz.gra;

import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/** Pobiera nowe wersje gry z GitHuba. Bez zależności od Androida, żeby dało się go testować. */
final class Aktualizator {
    static final class Wersja {
        final int numer; final String nazwa, sha;
        Wersja(int numer, String nazwa, String sha) { this.numer = numer; this.nazwa = nazwa; this.sha = sha; }
        static Wersja czytaj(String json) throws IOException {
            return new Wersja(Integer.parseInt(pole(json, "\"numer\"\\s*:\\s*(\\d{1,9})")),
                    pole(json, "\"nazwa\"\\s*:\\s*\"([^\"]{1,40})\""), pole(json, "\"sha256\"\\s*:\\s*\"([0-9a-f]{64})\""));
        }
        private static String pole(String json, String wzor) throws IOException {
            Matcher m = Pattern.compile(wzor).matcher(json);
            if (!m.find()) throw new IOException("niepełny opis wersji");
            return m.group(1);
        }
    }
    interface Postep { void procent(int p); }

    private static final int LIMIT = 40_000_000, MAKS_PROB = 2;
    private final String adres; private final File katalog;

    Aktualizator(String adres, File katalog) { this.adres = adres; this.katalog = katalog; katalog.mkdirs(); }

    private File gra(int n) { return new File(katalog, "gra-" + n + ".html"); }
    private File opis() { return new File(katalog, "wersja.json"); }
    private File proba(int n) { return new File(katalog, "proba-" + n); }

    /** Pobrana wersja, jeśli jest nowsza niż wbudowana i daje się uruchomić; inaczej wbudowana. */
    Wersja wybierz(Wersja wbudowana) {
        try {
            Wersja w = Wersja.czytaj(tekst(new FileInputStream(opis())));
            if (w.numer > wbudowana.numer && gra(w.numer).isFile() && proba(w.numer).length() < MAKS_PROB) return w;
        } catch (IOException e) { /* nic nie pobrano */ }
        return wbudowana;
    }
    InputStream otworz(Wersja w) throws IOException { return new FileInputStream(gra(w.numer)); }

    /** Licznik nieudanych startów: dwie próby bez dojścia do ekranu tytułowego odrzucają wersję. */
    void start(Wersja w) throws IOException { try (OutputStream o = new FileOutputStream(proba(w.numer), true)) { o.write('x'); } }
    void gotowe(Wersja w) { proba(w.numer).delete(); }

    /** Zwraca pobraną nowszą wersję albo null, gdy bieżąca jest aktualna. */
    Wersja pobierz(Wersja biezaca, Postep p) throws Exception {
        String json = tekst(polacz(adres + "wersja.json"));
        Wersja w = Wersja.czytaj(json);
        if (w.numer <= biezaca.numer || proba(w.numer).length() >= MAKS_PROB) return null;
        File tmp = new File(katalog, "pobieranie.tmp");
        HttpURLConnection c = laczenie(adres + "Siepacz.html");
        long rozmiar = c.getContentLength(); long ile = 0; int ost = -1;
        MessageDigest md = MessageDigest.getInstance("SHA-256");
        try (InputStream in = c.getInputStream(); FileOutputStream out = new FileOutputStream(tmp)) {
            byte[] b = new byte[65536];
            for (int n; (n = in.read(b)) > 0; ) {
                if ((ile += n) > LIMIT) throw new IOException("plik za duży");
                md.update(b, 0, n); out.write(b, 0, n);
                int pr = rozmiar > 0 ? (int) Math.min(100, ile * 100 / rozmiar) : -1;
                if (pr != ost) { ost = pr; p.procent(pr); }
            }
            out.getFD().sync();
        } finally { c.disconnect(); }
        StringBuilder h = new StringBuilder();
        for (byte x : md.digest()) h.append(String.format("%02x", x));
        if (!h.toString().equals(w.sha)) { tmp.delete(); throw new IOException("suma kontrolna się nie zgadza"); }
        if (!tmp.renameTo(gra(w.numer))) throw new IOException("brak miejsca");
        File t2 = new File(katalog, "wersja.tmp");
        try (OutputStream o = new FileOutputStream(t2)) { o.write(json.getBytes(StandardCharsets.UTF_8)); }
        if (!t2.renameTo(opis())) throw new IOException("brak miejsca");
        File[] stare = katalog.listFiles();
        if (stare != null) for (File f : stare)
            if (f.getName().startsWith("gra-") && !f.equals(gra(w.numer)) && !f.equals(gra(biezaca.numer))) f.delete();
        return w;
    }

    private static HttpURLConnection laczenie(String u) throws IOException {
        HttpURLConnection c = (HttpURLConnection) new URL(u).openConnection();
        c.setConnectTimeout(10000); c.setReadTimeout(20000); c.setUseCaches(false);
        if (c.getResponseCode() != 200) { int k = c.getResponseCode(); c.disconnect(); throw new IOException("GitHub odpowiedział " + k); }
        return c;
    }
    private static InputStream polacz(String u) throws IOException { return laczenie(u).getInputStream(); }
    static String tekst(InputStream in) throws IOException {
        try (InputStream i = in) {
            byte[] b = new byte[4096]; int n, r = 0;
            while (r < b.length && (n = i.read(b, r, b.length - r)) > 0) r += n;
            return new String(b, 0, r, StandardCharsets.UTF_8);
        }
    }
}
