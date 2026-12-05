import math

""" Change me """

distance_cm = 70
xheight_factor = 0.47
fontsize_points = 15
realdpi_dots = 96

""" Don't touch """

# https://www.imarc.com/blog/best-font-size-for-any-device
#
# The “x-height critical size” of text—in other words,
# the minimum size—is about 4.5 points at 16″,
# or about 0.2° of visual arc, for readers with 20/20 vision.
# For older readers, this increases to 0.3° (~6 pts);
# for those with much older and less flexible eyes,
# it rises to as much as 1.0° (~20 pts).
#
# https://jov.arvojournals.org/article.aspx?articleid=2191906

"""
FONT	X-HEIGHT RATIO
Arial	            0.519
Arial Unicode MS	0.518
Calibri	            0.466
Cambria	            0.466
Candara	            0.463
Code2000	        0.444
Comics Sans MS	    0.532
Courier	            0.425
Courier New	        0.423
Garamond	        0.384
Georgia	            0.481
Helvetica	        0.523
Tahoma	            0.545
Times New Roman	    0.448
Trebuchet MS	    0.523
Verdana	            0.545
"""

distance_inches = distance_cm / 2.54
distance_points = int(distance_inches * 72)

# 96/72 = 1.333
fontsize_pixels = round(fontsize_points * 1.333,2)
xheight_points = round(fontsize_points * xheight_factor * 96/realdpi_dots,2)

arctang = round(math.degrees(math.atan(xheight_points / distance_points)),2)

print ("Fontsize in points: %s" % fontsize_points)
print ("Fontsize in pixels: %s" % fontsize_pixels)
print ("x-height factor: %s" % xheight_factor)
print ("x-height in physical points: %s" % xheight_points)
print ("distance in points: %s" % distance_points)
print ("arctangent: %s" % arctang)