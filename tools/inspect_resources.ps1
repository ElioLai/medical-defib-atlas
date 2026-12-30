# Read the CLI resource table as data without running or loading the tested EXE.
param([Parameter(Mandatory)][string]$Path)
$ErrorActionPreference = 'Stop'
$stream = [System.IO.File]::OpenRead($Path)
$pe = [System.Reflection.PortableExecutable.PEReader]::new($stream)
try {
    $meta = [System.Reflection.Metadata.PEReaderExtensions]::GetMetadataReader($pe)
    $rva = $pe.PEHeaders.CorHeader.ResourcesDirectory.RelativeVirtualAddress
    $section = $pe.PEHeaders.SectionHeaders[$pe.PEHeaders.GetContainingSectionIndex($rva)]
    $start = $section.PointerToRawData + $rva - $section.VirtualAddress
    $block = $pe.GetSectionData($rva)
    $result = foreach ($handle in $meta.ManifestResources) {
        $resource = $meta.GetManifestResource($handle)
        if (!$resource.Implementation.IsNil) { throw 'Unexpected external assembly resource' }
        $offset = [int]$resource.Offset
        $length = [System.BitConverter]::ToInt32([byte[]]$block.GetContent($offset, 4), 0)
        [pscustomobject]@{
            name = $meta.GetString($resource.Name)
            start = $start + $offset + 4
            size = $length
        }
    }
    $result | ConvertTo-Json -Compress
}
finally {
    $pe.Dispose()
    $stream.Dispose()
}
