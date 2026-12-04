shader_type spatial;
// World-space groundskeeping detail adapted from Web v323 stadium-fx.js.
// Uses the original imported texture and base tint, without extra meshes.
uniform sampler2D base_map : source_color, filter_linear_mipmap_anisotropic, repeat_enable;
uniform vec4 base_color : source_color = vec4(1.0);
uniform vec2 uv_scale = vec2(1.0);
uniform vec2 uv_offset = vec2(0.0);
uniform bool wet = false;
varying vec3 field_position;
float dirt_hash(vec2 p) {
	p = fract(p * vec2(234.13, 567.89));
	p += dot(p,p+19.19);
	return fract(p.x*p.y);
}
float dirt_noise(vec2 p) {
	vec2 i=floor(p);
	vec2 f=fract(p);
	f=f*f*(3.0-2.0*f);
	return mix(mix(dirt_hash(i),dirt_hash(i+vec2(1.0,0.0)),f.x),mix(dirt_hash(i+vec2(0.0,1.0)),dirt_hash(i+vec2(1.0)),f.x),f.y);
}
void vertex() {
	field_position = (MODEL_MATRIX * vec4(VERTEX,1.0)).xyz;
}
void fragment() {
	vec2 fp = field_position.xz;
	float fade = 1.0-smoothstep(0.05,0.35,fwidth(fp.x)+fwidth(fp.y));
	float mound=distance(fp,vec2(0.0,18.4));
	float home=length(fp);
	float arc=distance(fp,vec2(0.0,18.0));
	float rake_mound=sin(mound*26.0)*(1.0-smoothstep(2.2,3.1,mound));
	float rake_home=sin(home*24.0)*(1.0-smoothstep(2.6,3.8,home));
	float rake_arc=sin(arc*20.0)*smoothstep(15.0,18.0,arc);
	float rake=(rake_mound+rake_home+rake_arc*0.65)*0.032*fade;
	float damp=(1.0-smoothstep(0.5,2.9,mound))*0.10+(1.0-smoothstep(0.7,2.8,home))*0.08;
	float grain=(dirt_noise(fp*22.0)-0.5)*0.09*fade+(dirt_noise(fp*3.5)-0.5)*0.05;
	ALBEDO=texture(base_map,UV*uv_scale+uv_offset).rgb*base_color.rgb*(1.0-damp+rake+grain);
	ROUGHNESS=wet ? 0.48 : clamp(0.92-damp*0.35-rake*1.5,0.72,0.98);
}
