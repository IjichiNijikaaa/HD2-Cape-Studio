/**
 * Exact 64x64 UV0 -> UV1 displacement table baked from Helldivers 2 vanilla cape mesh
 * MESH 4088 (6,010 triangles, preferring front-facing normals).
 *
 * In the vanilla cape shader:
 *   - UV0 samples IdMasksArray (material masks & cutout alpha)
 *   - UV1 samples DecalSheet (full-color art & foil alpha cutouts)
 *
 * Each cell stores (du, dv) = (u1 - u0, v1 - v0) quantized as little-endian Int16
 * scaled by 1,000,000 (0.002px precision at 2K; ~0.36px mean vertex error).
 */
export const UV_WARP_GRID_SIZE = 64;
export const UV_WARP_SCALE = 1000000;

const UV_WARP_INT16_B64 =
  'aPma82j5mvNo+ZrzaPma82j5mvNo+ZrzaPma82j5mvNo+ZrzaPma82j5mvNo+ZrzaPma82j5mvNo+ZrzaPma82j5mvNo+ZrzaPma' +
  '82j5mvNo+ZrzaPma82j5mvNo+ZrzVveq9y3t1vPZ64by2euG8tnrhvLZ64by2euG8tnrhvJ86IwRfOiMEXT0iPt09Ij7dPSI+3T0' +
  'iPt09Ij7EPeG76EH+/KhB/vyoQf78qEH+/KhB/vyoQf78qEH+/KhB/vyoQf78qEH+/KhB/vyoQf78qEH+/KhB/vyoQf78qEH+/Kh' +
  'B/vyoQf78qEH+/KhB/vyoQf78qEH+/KhB/vyoQf78mj5mvNo+ZrzaPma82j5mvNo+ZrzaPma82j5mvNo+ZrzaPma82j5mvNo+Zrz' +
  'aPma82j5mvNo+ZrzaPma82j5mvNo+ZrzaPma82j5mvNo+ZrzaPma82j5mvNo+ZrzaPma81b3qvct7dbz2euG8tnrhvLZ64by2euG' +
  '8tnrhvLZ64byfOiMEXzojBF86IwRdPSI+3T0iPt09Ij7dPSI+xD3hu+hB/vyoQf78qEH+/KhB/vyoQf78qEH+/KhB/vyoQf78qEH' +
  '+/KhB/vyoQf78qEH+/KhB/vyoQf78qEH+/KhB/vyoQf78qEH+/KhB/vyoQf78qEH+/KhB/vyoQf78qEH+/Jo+ZrzaPma82j5mvNo' +
  '+ZrzaPma82j5mvNo+ZrzaPma82j5mvNo+ZrzaPma82j5mvNo+ZrzaPma82j5mvNo+ZrzaPma82j5mvNo+ZrzaPma82j5mvNo+Zrz' +
  'aPma82j5mvNW96r3Le3W89nrhvLZ64by2euG8tnrhvLZ64by2euG8nzojBF86IwRfOiMEXT0iPt09Ij7dPSI+3T0iPsQ94bvoQf7' +
  '8qEH+/KhB/vyoQf78qEH+/KhB/vyoQf78qEH+/KhB/vyoQf78qEH+/KhB/vyoQf78qEH+/KhB/vyoQf78qEH+/KhB/vyoQf78qEH' +
  '+/KhB/vyoQf78qEH+/KhB/vyaPma82j5mvNo+ZrzaPma82j5mvNo+ZrzaPma82j5mvNo+ZrzaPma82j5mvNo+ZrzaPma82j5mvNo' +
  '+ZrzaPma82j5mvNo+ZrzaPma82j5mvNo+ZrzaPma82j5mvNo+ZrzVveq9y3t1vPZ64by2euG8tnrhvLZ64by2euG8tP4oPJ86IwR' +
  'fOiMEXzojBF86IwRdPSI+3T0iPt09Ij7EPeG76EH+/KhB/vyoQf78qEH+/KhB/vyoQf78qEH+/KhB/vyoQf78qEH+/KhB/vyoQf7' +
  '8qEH+/KhB/vyoQf78qEH+/KhB/vyoQf78qEH+/KhB/vyoQf78qEH+/KhB/vyoQf78mj5mvNo+ZrzaPma82j5mvNo+ZrzaPma82j5' +
  'mvNo+ZrzaPma82j5mvNo+ZrzaPma82j5mvNo+ZrzaPma82j5mvNo+ZrzaPma82j5mvNo+ZrzaPma82j5mvNo+ZrzaPma81b3qvct' +
  '7dbz2euG8tnrhvLZ64by2euG8tP4oPLT+KDyfOiMEXzojBF86IwRfOiMEXT0iPt09Ij7dPSI+xD3hu+hB/vyoQf78qEH+/KhB/vy' +
  'oQf78qEH+/KhB/vyoQf78qEH+/KhB/vyoQf78qEH+/KhB/vyoQf78qEH+/KhB/vyoQf78qEH+/KhB/vyoQf78qEH+/KhB/vyoQf7' +
  '8qEH+/Jo+ZrzaPma82j5mvNo+ZrzaPma82j5mvNo+ZrzaPma82j5mvNo+ZrzaPma82j5mvNo+ZrzaPma82j5mvNo+ZrzaPma82j5' +
  'mvNo+ZrzaPma82j5mvNo+ZrzaPma82j5mvNW96r3Le3W89nrhvLZ64by2euG8tP4oPLT+KDy5wQo9k7/4AN86IwRfOiMEXzojBF8' +
  '6IwRdPSI+3T0iPsQ94bvoQf78qEH+/KhB/vyoQf78qEH+/KhB/vyoQf78qEH+/KhB/vyoQf78qEH+/KhB/vyoQf78qEH+/KhB/vy' +
  'oQf78qEH+/KhB/vyoQf78qEH+/KhB/vyoQf78qEH+/KhB/vyaPma82j5mvNo+ZrzaPma82j5mvNo+ZrzaPma82j5mvNo+ZrzaPma' +
  '82j5mvNo+ZrzaPma82j5mvNo+ZrzaPma82j5mvNo+ZrzaPma82j5mvNo+ZrzaPma82j5mvNo+ZrzVveq9y3t1vPZ64by2euG8tP4' +
  'oPLT+KDy5wQo9ucEKPZO/+ADQO65DXzojBF86IwRfOiMEXT0iPt09Ij7EPeG76EH+/KhB/vyoQf78qEH+/KhB/vyoQf78qEH+/Kh' +
  'B/vyoQf78qEH+/KhB/vyoQf78qEH+/KhB/vyoQf78qEH+/KhB/vyoQf78qEH+/KhB/vyoQf78qEH+/KhB/vyoQf78lv+Ge1b/hnt' +
  'W/4Z7Vv+Ge1b/hntW/4Z7Vv+Ge1b/hntW/4Z7Vv+Ge1b/hntW/4Z7Vv+Ge1b/hntW/4Z7Vv+Ge1b/hntW/4Z7Vv+Ge1b/hntW/4Z' +
  '7Vv+Ge1b/hntW/4Z7Rn92+698cXxMe+L9tP4oPLT+KDy5wQo9ucEKPa9BwP8Tv/gA07/4ANA7rkNfOiMEXzojBGV9cYDAfv283z5' +
  'Y+kKAtjtCgLY7QoC2O0KAtjtCgLY7QoC2O0KAtjtCgLY7QoC2O0KAtjtCgLY7QoC2O0KAtjtCgLY7QoC2O0KAtjtCgLY7QoC2O0K' +
  'AtjtCgLY7QoC2O0KAtjtCgLY7QoC2O3c/f7h3P3+4dz9/uHc/f7h3P3+4dz9/uHc/f7h3P3+4dz9/uHc/f7h3P3+4dz9/uHc/f7h' +
  '3P3+4dz9/uHc/f7h3P3+4dz9/uHc/f7h3P3+4dz9/uHc/f7h3P3+4dz9/uFO/QvoBfpk7Tj69PGZ+XD25wQo9ucEKPa9BwP8ZQj4' +
  '/E7/4ANO/+ADQO65DUDuuQ2a8oULlfXA/O34wepJ9tjePf5m3T3+Zt09/mbdPf5m3T3+Zt09/mbdPf5m3T3+Zt09/mbdPf5m3T3+' +
  'Zt09/mbdPf5m3T3+Zt09/mbdPf5m3T3+Zt09/mbdPf5m3T3+Zt09/mbdPf5m3T3+Zt09/mbdNwER4AsFVOU096bXNPem1zT3ptc0' +
  '96bXNPem1zT3ptc096bXNPem1zT3ptc096bXNPem1zT3ptc096bXNPem1zT3ptc096bXNPem1zT3ptc096bXNPem1zT3ptc096bX' +
  'mAAz4O3/7+SqAB3r6vtZ8gMAMfi9BwP8vQcD/GUI+PxO/+ADTv/gA2gApAtJ/VAK1/t4A1n5S/Ll+Png+vgz1UH+q85B/qvOQf6r' +
  'zkH+q85B/qvOQf6rzkH+q85B/qvOQf6rzkH+q85B/qvOQf6rzkH+q85B/qvOQf6rzkH+q85B/qvOQf6rzkH+q85B/qvOQf6rzkH+' +
  'q86I/yjoavtL6zcBEeA3ARHgNwER4AsFVOULBVTlCwVU5VD6StVQ+krVUPpK1VD6StVQ+krVUPpK1VD6StVQ+krVUPpK1VD6StVQ' +
  '+krVUPpK1VD6StVQ+krVUPpK1VD6StVQ+krVUPpK1W0HT9miBBjegwKC5N4AV+ss/6n31ASx+8UEQf1lCPj8YAx5ADoKXgWsCigH' +
  '+AhcBDgE+Phb/IjspPnD2+v41NBx/JXFcfyVxXH8lcVx/JXFcfyVxXH8lcVx/JXFcfyVxXH8lcVx/JXFcfyVxXH8lcVx/JXFcfyV' +
  'xXH8lcVx/JXFcfyVxXH8lcWI/yjoiP8o6Ij/KOhq+0vravtL62r7S+s3ARHgNwER4DcBEeA3ARHgNwER4AsFVOULBVTlCwVU5QsF' +
  'VOULBVTlR/vd1Uf73dVH+93VR/vd1Uf73dVH+93VR/vd1Uf73dVH+93VR/vd1Uf73dVH+93VR/vd1Uf73dWaB2bZxAY23FEFZ+I7' +
  'BgPpQAXD8zMIHvyICU7+zQrbADwPCAHXD8UEpxEsAmURR/+PCQf0+/6u5tb5UNrz+GXRK/wkxSv8JMUr/CTFK/wkxSv8JMUr/CTF' +
  'K/wkxSv8JMUr/CTFK/wkxSv8JMUr/CTFK/wkxSv8JMWI/yjoiP8o6Ij/KOiI/yjoiP8o6Gr7S+tq+0vravtL62r7S+tq+0vrzf8C' +
  '283/Ats3ARHgNwER4DcBEeA3ARHgNwER4AsFVOULBVTlCwVU5QsFVOULBVTlngf8554H/OeeB/zn7PyZ1uz8mdbs/JnW7PyZ1uz8' +
  'mdbs/JnW7PyZ1uz8mdbs/JnWVgc32+0HzN9mB1DlAg2Y6wAM/PTiCsj8bwn7APILjwWsEWEDYxbNAjsZDAGNF3T6TAs+8YoEOeQa' +
  '/LrcYPhW1lL6VM5S+lTOUvpUzlL6VM5S+lTOUvpUzlL6VM5S+lTOUvpUzo74AumO+ALpjvgC6Yj/KOiI/yjoiP8o6Ij/KOiI/yjo' +
  'avtL62r7S+tq+0vravtL62r7S+tn863sZ/Ot7M3/AtvN/wLbzf8C283/Ats3ARHgNwER4DcBEeA3ARHgNwER4AsFVOULBVTlCwVU' +
  '5QsFVOULBVTlngf8554H/OeeB/znngf859UAUtjVAFLY1QBS2NUAUtjVAFLY1QBS2PII29+/CJ3lCguu63ISEfEgEHv4/gsKADcJ' +
  '1QNrC60GcRLNBO0aQgJdIIIArB3b+SoQD/EuCVroOf524uj5zN1H+kLZR/pC2Uf6QtlH+kLZR/pC2Uf6QtmO+ALpjvgC6Y74AumO' +
  '+ALpiP8o6Ij/KOiI/yjoiP8o6Ij/KOhq+0vravtL62r7S+tq+0vravtL62fzrexn863sZ/Ot7Gfzreys/4fbzf8C283/AtvN/wLb' +
  'zf8C283/Ats3ARHgNwER4DcBEeA3ARHgNwER4AsFVOULBVTlCwVU5QsFVOULBVTlngf8554H/OeeB/znngf8554H/OfRBQfd0QUH' +
  '3dEFB92JCQ3lHwpc690NZfCRFSz1dhQY/LUPtwGrCn0EVAskBi4TfASwG2YCCyJXAG8gPPtuF8Pz7g1Y7Y8C/OhH+qjlX/ht41/4' +
  'beNf+G3jjvgC6Y74AumO+ALpjvgC6Y74AumI/yjoiP8o6Ij/KOiI/yjoiP8o6Gr7S+tq+0vravtL62r7S+tq+0vrZ/Ot7Gfzrexn' +
  '863sZ/Ot7GfzrezU8RforP+H26z/h9us/4fbzf8C283/AtvN/wLbzf8C283/Ats3ARHgNwER4DcBEeA3ARHgNwER4AsFVOULBVTl' +
  'CwVU5QsFVOULBVTlngf8554H/OeeB/znngf850IIdeRCCHXkfgqM6SELGe/JEKrzeRZ79xwXVv1FEYYA5QmPAjkLuAKoEtMAeRq9' +
  'AD4fv/5uHhX68xi89AwSvO8iCJTt9/2O6j36/ek9+v3pjvgC6Y74AumO+ALpjvgC6Yj/KOiI/yjoiP8o6Ij/KOiI/yjoavtL62r7' +
  'S+tq+0vravtL62r7S+tn863sZ/Ot7Gfzrexn863sZ/Ot7NTxF+im8vfqpvL36qz/h9us/4fbrP+H26z/h9us/4fbzf8C283/AtvN' +
  '/wLbzf8C283/Ats3ARHgNwER4DcBEeA3ARHgNwER4AsFVOULBVTlCwVU5QsFVOULBVTlngf8554H/OeeB/znwQgy6U0KX+xEC2Dw' +
  'AhEq87AW4veYFj/8lw+y/V4IIv+MCQr/lhDt/CAXfPxhGzf7Rxq5954U7PKBEq7uHAxm7PcEquuo/snqjvgC6Y74AumO+ALpiP8o' +
  '6Ij/KOiI/yjoiP8o6Ij/KOhq+0vravtL62r7S+tq+0vravtL62fzrexn863sZ/Ot7Gfzrexn863s1PEX6NTxF+im8vfqpvL36qby' +
  '9+oA/hDfAP4Q36z/h9us/4fbrP+H26z/h9us/4fbzf8C283/AtvN/wLbzf8C283/Ats3ARHgNwER4DcBEeA3ARHgNwER4AsFVOUL' +
  'BVTlCwVU5QsFVOWGBijohgYo6DwHEepyCTrsPwqH8FgP/fIZEUP2gxBt+RgMAPvVBXL8nQh6/LkO3PkMEjf5Cxbz9yYUDfRHEFPw' +
  'Vw2v7VsO2uwACoLrIwUf6Sf+4+Yn/uPmiP8o6Ij/KOiI/yjoiP8o6Gr7S+tq+0vravtL62r7S+tq+0vrZ/Ot7Gfzrexn863sZ/Ot' +
  '7GfzrezU8Rfo1PEX6Kby9+qm8vfqpvL36qby9+qm8vfqAP4Q3wD+EN8A/hDfAP4Q36z/h9us/4fbrP+H26z/h9us/4fbzf8C283/' +
  'AtvN/wLbzf8C283/Ats3ARHgNwER4DcBEeA3ARHgNwER4AsFVOULBVTlCwVU5b4EKOeSBqHpFQdh7HEI3u9VCcPyQAtM9qALRPkj' +
  'Bwz6+wPy+oEGIvp1CTb4mAwz92QQsPWZEATzggzx7l4LLu3zC3rscgv064kJ/+nDA47oiP8o6Ij/KOiI/yjoavtL62r7S+tq+0vr' +
  'avtL62r7S+tn863sZ/Ot7Gfzrexn863sZ/Ot7NTxF+jU8Rfo1PEX6Kby9+qm8vfqpvL36qby9+qm8vfqpvL36lP4zeUA/hDfAP4Q' +
  '3wD+EN8A/hDfAP4Q36z/h9us/4fbrP+H26z/h9us/4fbzf8C283/AtvN/wLbzf8C283/Ats3ARHgNwER4DcBEeA3ARHgFQP94xUD' +
  '/ePFAyjn5gWf6QwGQO0UBtnwGAS489cEdvdaCFP5ngYs+uoE2PlgBhv5fQnM9ywMwvZrDfj14QxF81AKXvEMDI7vWg3o7aUMV+xa' +
  'Cb7q6QUu6mEAG+phABvqavtL62r7S+tq+0vravtL62fzrexn863sZ/Ot7Gfzrexn863s1PEX6NTxF+jU8RfopvL36qby9+qm8vfq' +
  'pvL36qby9+qm8vfqpvL36qby9+pT+M3lU/jN5VP4zeUA/hDfAP4Q3wD+EN8A/hDfAP4Q36z/h9us/4fbrP+H26z/h9us/4fbzf8C' +
  '283/AtvN/wLbzf8C283/Ats3ARHgNwER4DcBEeAXAsPj0AIC52EEueknBeTsxQRB8UMDePSWAkL3BgQU+ZQE5fnhA4H5yAbH+YkJ' +
  'cfijCMv3+Ql39okJIPXnCZnzhQwR8SIMfO/BC+HtSQYx7FQCsuoq/b3ravtL62r7S+tq+0vrZ/Ot7Gfzrexn863sZ/Ot7GfzrezU' +
  '8Rfo1PEX6NTxF+jU8RfopvL36qby9+qm8vfqpvL36qby9+qm8vfqpvL36qby9+qm8vfqU/jN5VP4zeVT+M3lU/jN5VP4zeUA/hDf' +
  'AP4Q3wD+EN8A/hDfAP4Q36z/h9us/4fbrP+H26z/h9us/4fbzf8C283/AtvN/wLbzf8C2/QAw9/0AMPfEgEc46ABH+ZgA47pIwQe' +
  '7QgElPCcA0Dz/gHg9jIDb/hpA5b4iQTY+NcGovmECF/4mAin9zoJd/aHCmn1bAry85cKivIYCrfw0AfF7r4Cne1d/PnrXPr563z3' +
  '8+x89/PsZ/Ot7Gfzrexn863sZ/Ot7NTxF+jU8Rfo1PEX6NTxF+im8vfqpvL36qby9+qm8vfqpvL36qby9+qm8vfqpvL36qby9+rJ' +
  '+RLyyfkS8mP0M+tj9DPrU/jN5VP4zeVT+M3lU/jN5VP4zeUA/hDfAP4Q3wD+EN8A/hDfAP4Q36z/h9us/4fbrP+H26z/h9us/4fb' +
  'zf8C283/AtvN/wLbk/9C39f/suJlALHlzgBM6QUDFu3cAsjvxAOk8ggDGPWeBOb26gQ597wG7vcWBrz4KgbU98cHyfeACvD27AxM' +
  '9VcL1vNgCQvzCQjh8eUE9e/d/vLtPfgf7dj12esR86zsZ/Ot7Gfzrexn863s1PEX6NTxF+jU8Rfo1PEX6NTxF+im8vfqpvL36qby' +
  '9+qm8vfqpvL36qby9+qm8vfqpvL36sn5EvLJ+RLyyfkS8sn5EvJj9DPrY/Qz62P0M+tj9DPrU/jN5VP4zeVT+M3lU/jN5VP4zeUA' +
  '/hDfAP4Q3wD+EN8A/hDfAP4Q36z/h9us/4fbrP+H26z/h9vp/r/c6f6/3Dn+1t8+/sriqf+k5Ub+i+j/AOnrPAMx79wCavHHA5nz' +
  'AQX79LkF2fXHBsD2dAbp9rkF+/Y+CSz3igzx9gkOgvUmDJj0XAtU8+UIWPI9BfbvS/2E7lL0V+xf8tXrivIT66bxN+um8Tfr1PEX' +
  '6NTxF+jU8Rfo1PEX6Kby8umm8vfqpvL36qby9+qm8vfqpvL36qby9+qm8vfqyfkS8sn5EvLJ+RLyyfkS8sn5EvK4/or0RPVP7mP0' +
  'M+tj9DPrY/Qz62P0M+tj9DPrU/jN5VP4zeVT+M3lU/jN5VP4zeUA/hDfAP4Q3wD+EN8A/hDfAP4Q36z/h9us/4fbrP+H2/X9wt4k' +
  '/e3gEf1n4+D9lubi/MTo5//M69wChe7oAWfwIwR58rkFqPOTBbH0rQac9d0Fp/X5BeD1qgjC9VoNFfZaEGv0DQ5g9HIL7fK+Ccjx' +
  'lQMc8L76mO5z8uDs1e75627xBevd8PHq1PEX6NTxF+jU8RfopvLy6aby8umm8vfqpvL36qby9+qm8vfqpvL36qby9+rJ+RLyyfkS' +
  '8sn5EvLJ+RLyyfkS8rj+ivS4/or0uP6K9MX2dvhE9U/uRPVP7mP0M+tj9DPrY/Qz62P0M+tj9DPrU/jN5VP4zeVT+M3lU/jN5VP4' +
  'zeUA/hDfAP4Q3wD+EN8A/hDfB/6Q3Qf+kN0T/Vjh0fwb4gT8HOSC/HXmpvos6J/+ZuvYAhju/gKK78oE6PC+BvHxhQWp8qAGs/NJ' +
  'B8/zoQfm86QIyPPODlTzKxGF8gcRgfL4DSPxzglV8AIEae/2+BLu1u5V7F7s+ev+70nrsfAR6vrwAun68ALppvLy6aby8umm8vfq' +
  'pvL36qby9+qm8vfqpvL36sn5EvLJ+RLyyfkS8sn5EvLJ+RLyuP6K9Lj+ivS4/or0uP6K9Lj+ivTF9nb4xfZ2+ET1T+5E9U/uRPVP' +
  '7mP0M+tj9DPrY/Qz62P0M+tj9DPrU/jN5VP4zeVT+M3lU/jN5VP4zeUA/hDfAP4Q3wD+EN/E+yThJvvO4iT7e+NW+73kYfrf5TP6' +
  'Aui5/ZXqIwId7GYDn+3RBdDuRgeS7+QFN/CRBkTxrQZi8aEHgPGdB5TxGQ1B8RMTN/C0EoDvmw5i72YKTe84A1ruXfjo7Yvs3eza' +
  '6vnrUO35677wN+u+8MnqpvLy6aby8umm8vfqpvL36qby9+qm8vfqyfkS8sn5EvLJ+RLyyfkS8sn5EvK4/or0uP6K9Lj+ivS4/or0' +
  'uP6K9LEApvKxAKbyxfZ2+MX2dvjF9nb4xfZ2+ET1T+5E9U/uRPVP7mP0M+tj9DPrY/Qz62P0M+tj9DPrU/jN5VP4zeVT+M3lU/jN' +
  '5VP65uJT+ubizvno4lX5WOSb+C7lOPnv5Fv5Pebi9x/ncfwT6WYCy+pvBNXr2gYp7LUHSu1FBv7tLQa97vYGF+9FB1Xv4Qhq77YO' +
  'Qu95E67tExOQ7bUOue3CBznttwGC7Tj37eyA61vtPOer7BjqDOyN7/nrvvDo68/xGeym8vfqpvL36qby9+rJ+RLyyfkS8sn5EvLJ' +
  '+RLyyfkS8rj+ivS4/or0uP6K9Lj+ivS4/or0sQCm8rEApvKxAKbysQCm8sX2dvjF9nb4xfZ2+MX2dvjF9nb4RPVP7kT1T+5E9U/u' +
  'RPVP7mP0M+tj9DPrY/Qz62P0M+tj9DPrU/jN5VP4zeVT+M3lC/fY5SH3WOWc9prly/a35Or2yeRB9zHlPPcG50j8P+e0AV/prwM1' +
  '6cQGoOmGCGDqTgdV6z4HGOw8CFfsiQln7D8KPO24Dwnt3xJ77MYR/+sXDi/sSQds7DQA6uw19X3squnt7Ivm7ewd6e3s3u0s7QPy' +
  'Cu3t8XbuG/UE7xv1BO/J+RLyyfkS8sn5EvLJ+RLyuP6K9Lj+ivS4/or0uP6K9Lj+ivSxAKbysQCm8rEApvKxAKbysQCm8n//E/nF' +
  '9nb4xfZ2+MX2dvjF9nb4xfZ2+MX2dvjF9nb4RPVP7kT1T+5E9U/uRPVP7mP0M+tj9DPrY/Qz62P0M+to9GnoaPRp6O30bOfM833m' +
  '1fPq5RD05uSQ9Lbj4PUV5IL2ZOUg+4zl1QCF5pkCyufeBFbnTwfX56gGz+ieBmDpWgiI6q8IHuseCDPr9g2B6ysSIusREHjqYQxN' +
  '6vkFD+us//nrPvb5613nP+zg4+3s0+nt7KrsCO0i8x/uTvNr7/L15PDJ+RLyyfkS8sn5EvK4/or0uP6K9Lj+ivS4/or0uP6K9LEA' +
  'pvKxAKbysQCm8rEApvKxAKbyf/8T+X//E/l//xP5xfZ2+MX2dvjF9nb4xfZ2+MX2dvjF9nb4xfZ2+MX2dvhE9U/uRPVP7kT1T+5E' +
  '9U/uRPVP7mP0M+tj9DPrY/Qz6zLy8OkK8i/pjfFZ54TxBObK8MHjRvJR4+P0XuNa9GDiLvrY47H+0uRvAN7k2QI35X0Fa+VRBgrm' +
  'eQbg5qEH5OehB+/o4wYE6VUL9ulBDp3pWQ1p6coLM+nrBoTqcgAF6+L2c+uR7ELsxOft7CjtQ+0N8eLtpfTV7hD2WfBb9hDyovtU' +
  '86L7VPO4/or0uP6K9Lj+ivS4/or0sQCm8rEApvKxAKbysQCm8rEApvJ//xP5f/8T+X//E/myA9wBsgPcAS31gP4t9YD+xfZ2+MX2' +
  'dvjF9nb4xfZ2+MX2dvjF9nb4xfZ2+P71G/RE9U/uRPVP7kT1T+5E9U/ua/O+62vzvuup8S/qvvAg6e7vWeev72nlle/x45fxcOLX' +
  '9TvisPRe4TT50+Fs/j7jtf634q0B0eODA5LjjgTE5CAFgOUrBinmRQbM5gEGlueHCVToWg0E6BYNHelOCh3pDwg26TACi+qm+eHq' +
  'v/Dt67jrU+wG7xjthvT27Q/24O4Z+ePv0/rB8QX9KfO4/or0uP6K9Lj+ivSxAKbysQCm8rEApvKxAKbysQCm8n//E/l//xP5f/8T' +
  '+X//E/myA9wBsgPcAbID3AHH99D/LfWA/i31gP4t9YD+xfZ2+MX2dvjF9nb4xfZ2+MX2dvjF9nb4/vUb9P71G/RE9U/uRPVP7kT1' +
  'T+4a8xbs7/G26bXwr+jq7zTn2u7I4/fvZOOM8uHiafZP4dD0juCG+TPhGP7T4Xj+3OExALDhkQLt4nsDUuIaA5Xj8QTp48UECebA' +
  'BdPliQl65xUNNOf7C4Xn8Ag15xgH1+ltA4Tqpfyd6SXzHeyo8EfsUvPt7OH3P+4r+VvvKvoN77P8vvAL/n7xdwCm8ncApvKxAKby' +
  'sQCm8rEApvKxAKbyf/8T+X//E/l//xP5f/8T+bID3AGyA9wBsgPcAbID3AGyA9wBx/fQ/8f30P8t9YD+LfWA/i31gP4t9YD+xfZ2' +
  '+MX2dvjF9nb4xfZ2+MX2dvj+9Rv0/vUb9BH10+4R9dPuivOS7QLy+era8PXoyvFN52/vSeQR8WTjPPTO4Vn2U+GA9pPfNvrB34f+' +
  'EeGI/q3g+//T4OkBfOHxAY7h7gJk4wkDbuTRA0zluQVj5a4I6uVyCzTncgs05xwJi+foBh3pRQMd6bH96+qp9wXrMfVK7Bf3uOsQ' +
  '+e3sC/s97TT9oO4Y/u7vbf8T8pL/OPKxAKbysQCm8rEApvJ//xP5f/8T+X//E/l//xP5f/8T+bID3AGyA9wBsgPcAbID3AGyA9wB' +
  'sgPcAcf30P/H99D/x/fQ/8f30P8t9YD+LfWA/i31gP4t9YD+xfZ2+MX2dvjF9nb4xfZ2+P71G/T+9Rv08/Qt8cLzHu558j/r2vLt' +
  '6f/y1eZr8GTjPvL94X31fOEG95bg3PeT3xL87OC2/2rhSv984UQBfOH7ArnhdAJT4hcCZOPEA57k0QNM5YYFTOWQCLnmcgs059gK' +
  'NOcOCD/o6QUd6e4DHelQ/vjpP/e16gP5BesM+ebsR/rt7IX87eyd/YftGP4a7xj+6O8Z/r/wZf8h82X/IfN//xP5f/8T+X//E/l/' +
  '/xP5mACC/rID3AGyA9wBsgPcAbID3AGyA9wBsgPcAbID3AHH99D/x/fQ/8f30P/H99D/x/fQ/y31gP4t9YD+LfWA/i31gP4t9YD+' +
  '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';

let cachedGrid: Float32Array | null = null;

export function decodeUv0ToUv1WarpGrid(): Float32Array {
  if (cachedGrid) return cachedGrid;
  let bytes: Uint8Array;
  if (typeof atob === 'function') {
    const bin = atob(UV_WARP_INT16_B64);
    bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  } else {
    const nodeBuffer = (globalThis as unknown as { Buffer?: { from(s: string, enc: string): Uint8Array } }).Buffer;
    if (!nodeBuffer) throw new Error('Base64 decoder unavailable');
    const buf = nodeBuffer.from(UV_WARP_INT16_B64, 'base64');
    bytes = new Uint8Array(buf.buffer, buf.byteOffset, buf.byteLength);
  }
  const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const count = UV_WARP_GRID_SIZE * UV_WARP_GRID_SIZE * 2;
  const out = new Float32Array(count);
  const invScale = 1 / UV_WARP_SCALE;
  for (let i = 0; i < count; i++) {
    out[i] = dv.getInt16(i * 2, true) * invScale;
  }
  cachedGrid = out;
  return out;
}

/** Bilinear lookup mapping IdMasksArray UV0 (u0, v0) -> DecalSheet UV1 (out[0], out[1]). */
export function mapUv0ToUv1(u0: number, v0: number, out: [number, number]): void {
  const grid = decodeUv0ToUv1WarpGrid();
  const G = UV_WARP_GRID_SIZE;
  const fx = Math.max(0, Math.min(G - 1.0001, u0 * G - 0.5));
  const fy = Math.max(0, Math.min(G - 1.0001, v0 * G - 0.5));
  const x0 = fx | 0;
  const y0 = fy | 0;
  const x1 = x0 + 1 < G ? x0 + 1 : G - 1;
  const y1 = y0 + 1 < G ? y0 + 1 : G - 1;
  const wx = fx - x0;
  const wy = fy - y0;
  const i00 = (y0 * G + x0) * 2;
  const i10 = (y0 * G + x1) * 2;
  const i01 = (y1 * G + x0) * 2;
  const i11 = (y1 * G + x1) * 2;
  const w00 = (1 - wx) * (1 - wy);
  const w10 = wx * (1 - wy);
  const w01 = (1 - wx) * wy;
  const w11 = wx * wy;
  const du = grid[i00] * w00 + grid[i10] * w10 + grid[i01] * w01 + grid[i11] * w11;
  const dv = grid[i00 + 1] * w00 + grid[i10 + 1] * w10 + grid[i01 + 1] * w01 + grid[i11 + 1] * w11;
  out[0] = Math.max(0, Math.min(1, u0 + du));
  out[1] = Math.max(0, Math.min(1, v0 + dv));
}
