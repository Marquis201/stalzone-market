use market_launcher::{sha, ver, Manifest, Package, APP, DLL};
use std::{env, fs, io::Write};
fn main() {
    let args: Vec<_> = env::args().skip(1).collect();
    assert_eq!(args.len(), 5, "pack VERSION EXE DLL NOTES.txt OUTPUT.zip");
    let version = &args[0];
    ver(version).unwrap();
    let (exe, dll) = (fs::read(&args[1]).unwrap(), fs::read(&args[2]).unwrap());
    let info = Manifest {
        product: "stalzone-market-ru-win64-v1".into(),
        version: version.clone(),
        exe: sha(&exe),
        dll: sha(&dll),
        notes: fs::read_to_string(&args[3]).unwrap().trim().to_owned(),
    };
    let manifest = serde_json::to_vec_pretty(&info).unwrap();
    let mut z = zip::ZipWriter::new(std::io::Cursor::new(Vec::new()));
    for (name, data) in [("market.json", manifest), (APP, exe), (DLL, dll)] {
        z.start_file(
            name,
            zip::write::SimpleFileOptions::default()
                .compression_method(zip::CompressionMethod::Deflated)
                .compression_level(Some(5)),
        )
        .unwrap();
        z.write_all(&data).unwrap();
    }
    let p = Package::parse(z.finish().unwrap().into_inner()).unwrap();
    fs::write(&args[4], p.bytes).unwrap();
    println!("{}  {}", p.hash, args[4])
}
